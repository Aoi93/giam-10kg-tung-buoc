#!/usr/bin/env python3
"""Tạo data/foods.json từ USDA FoodData Central (SR Legacy, CC0).

Dùng:  python3 tools/build_foods.py [-v]
Script tự tải bộ dữ liệu công khai của USDA (khoảng 6 MB) nếu chưa có trong thư mục tạm.
Nguồn: https://fdc.nal.usda.gov/download-datasets
"""
import csv, io, json, os, sys, urllib.request, zipfile, pathlib

URL = "https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip"
ROOT = pathlib.Path(__file__).resolve().parent.parent
CACHE = pathlib.Path(os.environ.get("FDC_CACHE", "/tmp/fdc_sr_legacy.zip"))

G = lambda s, g: (s, g)
# (tên Việt, nhóm, tiền tố mô tả USDA, khẩu phần [(nhãn, gam), ...])
SPEC = [
 # ---- Cơm, bún, bánh, tinh bột ----
 ("Cơm trắng", "Tinh bột", "Rice, white, long-grain, regular, enriched, cooked", [G("1 chén đầy (150 g)",150), G("1 chén vừa (120 g)",120), G("1 chén vơi (90 g)",90)]),
 ("Cơm gạo lứt", "Tinh bột", "Rice, brown, long-grain, cooked", [G("1 chén (150 g)",150)]),
 ("Xôi / cơm nếp", "Tinh bột", "Rice, white, glutinous, unenriched, cooked", [G("1 chén (150 g)",150), G("1 gói xôi (150 g)",150)]),
 ("Bún / phở (đã trụng)", "Tinh bột", "Rice noodles, cooked", [G("1 tô (200 g)",200), G("1 chén (100 g)",100)]),
 ("Mì trứng (đã nấu)", "Tinh bột", "Noodles, egg, cooked, enriched, with added salt", [G("1 tô (200 g)",200)]),
 ("Mì ống / nui (đã nấu)", "Tinh bột", "Pasta, cooked, enriched, without added salt", [G("1 đĩa (150 g)",150)]),
 ("Bánh mì ổ nhỏ (không nhân)", "Tinh bột", "Bread, french or vienna (includes sourdough)", [G("1 ổ nhỏ (80 g)",80), G("1/2 ổ (40 g)",40)]),
 ("Bánh mì sandwich trắng", "Tinh bột", "Bread, white, commercially prepared (includes soft bread crumbs)", [G("1 lát (28 g)",28)]),
 ("Bánh mì nguyên cám", "Tinh bột", "Bread, whole-wheat, commercially prepared", [G("1 lát (28 g)",28)]),
 ("Yến mạch (khô)", "Tinh bột", "Oats (Includes foods for USDA's Food Distribution Program)", [G("1 phần (40 g)",40)]),
 ("Khoai lang luộc", "Tinh bột", "Sweet potato, cooked, boiled, without skin", [G("1 củ vừa (130 g)",130)]),
 ("Khoai tây luộc", "Tinh bột", "Potatoes, boiled, cooked without skin, flesh, without salt", [G("1 củ vừa (150 g)",150)]),
 ("Khoai môn luộc", "Tinh bột", "Taro, cooked, without salt", [G("1 củ vừa (100 g)",100)]),
 ("Sắn / khoai mì (sống)", "Tinh bột", "Cassava, raw", [G("1 khúc (100 g)",100)]),
 ("Bắp / ngô luộc", "Tinh bột", "Corn, sweet, yellow, cooked, boiled, drained, without salt", [G("1 bắp (100 g)",100)]),
 ("Bột mì đa dụng", "Tinh bột", "Wheat flour, white, all-purpose, enriched, bleached", [G("1 muỗng canh (8 g)",8)]),
 # ---- Thịt ----
 ("Thịt heo nạc thăn (nấu chín)", "Thịt", "Pork, fresh, loin, tenderloin, separable lean only, cooked, roasted", [G("1 phần (100 g)",100)]),
 ("Thịt heo xay (nấu chín)", "Thịt", "Pork, fresh, ground, cooked", [G("1 phần (100 g)",100)]),
 ("Thịt heo vai nạc (nấu chín)", "Thịt", "Pork, fresh, shoulder, whole, separable lean only, cooked, roasted", [G("1 phần (100 g)",100)]),
 ("Thịt ba chỉ (sống)", "Thịt", "Pork, fresh, belly, raw", [G("1 phần (100 g)",100)]),
 ("Sườn heo (hầm, cả mỡ)", "Thịt", "Pork, fresh, spareribs, separable lean and fat, cooked, braised", [G("1 phần (100 g)",100)]),
 ("Giăm bông (jambon)", "Thịt", "Ham, sliced, regular (approximately 11% fat)", [G("1 lát (20 g)",20)]),
 ("Thịt xông khói (nướng)", "Thịt", "Pork, cured, bacon, cooked, baked", [G("1 lát (10 g)",10)]),
 ("Thịt bò xay 85% nạc (nấu chín)", "Thịt", "Beef, ground, 85% lean meat / 15% fat, patty, cooked, broiled", [G("1 phần (100 g)",100)]),
 ("Bò thăn nướng", "Thịt", "Beef, tenderloin, steak, separable lean and fat, trimmed to 1/8\" fat, all grades, cooked, broiled", [G("1 phần (100 g)",100)]),
 ("Bò nạc đùi nướng", "Thịt", "Beef, round, top round steak, boneless, separable lean only, trimmed to 0\" fat, all grades, cooked, grilled", [G("1 phần (100 g)",100)]),
 ("Ức gà (bỏ da, nấu chín)", "Thịt", "Chicken, broilers or fryers, breast, meat only, cooked, roasted", [G("1 phần (100 g)",100), G("1 miếng ức (120 g)",120)]),
 ("Đùi gà (bỏ da, nấu chín)", "Thịt", "Chicken, broilers or fryers, thigh, meat only, cooked, roasted", [G("1 phần (100 g)",100)]),
 ("Gà quay (cả da)", "Thịt", "Chicken, broilers or fryers, meat and skin, cooked, roasted", [G("1 phần (100 g)",100)]),
 ("Cánh gà chiên bột", "Thịt", "Chicken, broilers or fryers, wing, meat and skin, cooked, fried, flour", [G("1 cánh (35 g)",35)]),
 ("Vịt quay (thịt, bỏ da)", "Thịt", "Duck, domesticated, meat only, cooked, roasted", [G("1 phần (100 g)",100)]),
 # ---- Cá, hải sản ----
 ("Cá basa / cá tra (nấu chín)", "Cá & hải sản", "Fish, catfish, channel, farmed, cooked, dry heat", [G("1 phần (100 g)",100)]),
 ("Cá hồi (nấu chín)", "Cá & hải sản", "Fish, salmon, Atlantic, farmed, cooked, dry heat", [G("1 phần (100 g)",100)]),
 ("Cá thu (nấu chín)", "Cá & hải sản", "Fish, mackerel, Atlantic, cooked, dry heat", [G("1 phần (100 g)",100)]),
 ("Cá rô phi (nấu chín)", "Cá & hải sản", "Fish, tilapia, cooked, dry heat", [G("1 phần (100 g)",100)]),
 ("Cá chép (nấu chín)", "Cá & hải sản", "Fish, carp, cooked, dry heat", [G("1 phần (100 g)",100)]),
 ("Cá hồng (nấu chín)", "Cá & hải sản", "Fish, snapper, mixed species, cooked, dry heat", [G("1 phần (100 g)",100)]),
 ("Cá tuyết (nấu chín)", "Cá & hải sản", "Fish, cod, Atlantic, cooked, dry heat", [G("1 phần (100 g)",100)]),
 ("Cá ngừ hộp ngâm nước", "Cá & hải sản", "Fish, tuna, light, canned in water, drained solids", [G("1/2 hộp (60 g)",60)]),
 ("Cá mòi sốt cà (hộp)", "Cá & hải sản", "Fish, sardine, Pacific, canned in tomato sauce, drained solids with bone", [G("1 con (40 g)",40)]),
 ("Tôm luộc / hấp", "Cá & hải sản", "Crustaceans, shrimp, mixed species, cooked, moist heat", [G("5 con vừa (60 g)",60), G("1 phần (100 g)",100)]),
 ("Mực chiên", "Cá & hải sản", "Mollusks, squid, mixed species, cooked, fried", [G("1 phần (100 g)",100)]),
 ("Cua luộc (thịt)", "Cá & hải sản", "Crustaceans, crab, blue, cooked, moist heat", [G("1 phần (100 g)",100)]),
 ("Nghêu / ngao hấp", "Cá & hải sản", "Mollusks, clam, mixed species, cooked, moist heat", [G("1 phần (100 g)",100)]),
 # ---- Trứng, sữa ----
 ("Trứng gà luộc", "Trứng & sữa", "Egg, whole, cooked, hard-boiled", [G("1 quả (50 g)",50), G("2 quả (100 g)",100)]),
 ("Trứng gà chiên", "Trứng & sữa", "Egg, whole, cooked, fried", [G("1 quả (46 g)",46)]),
 ("Trứng vịt (sống)", "Trứng & sữa", "Egg, duck, whole, fresh, raw", [G("1 quả (70 g)",70)]),
 ("Trứng cút (sống)", "Trứng & sữa", "Egg, quail, whole, fresh, raw", [G("1 quả (9 g)",9), G("5 quả (45 g)",45)]),
 ("Sữa tươi nguyên kem", "Trứng & sữa", "Milk, whole, 3.25% milkfat, with added vitamin D", [G("1 ly (200 ml)",206), G("1 hộp (180 ml)",185)]),
 ("Sữa tươi tách béo", "Trứng & sữa", "Milk, nonfat, fluid, with added vitamin A and vitamin D (fat free or skim)", [G("1 ly (200 ml)",204)]),
 ("Sữa đậu nành (không đường)", "Trứng & sữa", "Soymilk, original and vanilla, unfortified", [G("1 ly (250 ml)",250)]),
 ("Sữa chua không đường", "Trứng & sữa", "Yogurt, plain, low fat", [G("1 hộp (100 g)",100)]),
 ("Sữa chua Hy Lạp không béo", "Trứng & sữa", "Yogurt, Greek, plain, nonfat", [G("1 hộp (150 g)",150)]),
 ("Sữa đặc có đường", "Trứng & sữa", "Milk, canned, condensed, sweetened", [G("1 muỗng canh (20 g)",20)]),
 ("Phô mai cheddar", "Trứng & sữa", "Cheese, cheddar (Includes", [G("1 lát (20 g)",20)]),
 ("Phô mai mozzarella", "Trứng & sữa", "Cheese, mozzarella, whole milk", [G("1 lát (28 g)",28)]),
 ("Bơ (butter)", "Trứng & sữa", "Butter, salted", [G("1 muỗng cà phê (5 g)",5), G("1 muỗng canh (14 g)",14)]),
 # ---- Đậu, hạt ----
 ("Đậu hũ trắng", "Đậu & hạt", "Tofu, raw, firm, prepared with calcium sulfate", [G("1 bìa (100 g)",100)]),
 ("Đậu hũ chiên", "Đậu & hạt", "Tofu, fried", [G("1 miếng (30 g)",30)]),
 ("Đậu xanh (nấu chín)", "Đậu & hạt", "Mung beans, mature seeds, cooked, boiled, without salt", [G("1 chén (100 g)",100)]),
 ("Đậu đỏ (nấu chín)", "Đậu & hạt", "Beans, kidney, all types, mature seeds, cooked, boiled, without salt", [G("1 chén (100 g)",100)]),
 ("Đậu gà (nấu chín)", "Đậu & hạt", "Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt", [G("1 chén (100 g)",100)]),
 ("Đậu lăng (nấu chín)", "Đậu & hạt", "Lentils, mature seeds, cooked, boiled, without salt", [G("1 chén (100 g)",100)]),
 ("Đậu nành luộc (edamame)", "Đậu & hạt", "Soybeans, green, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Đậu Hà Lan luộc", "Đậu & hạt", "Peas, green, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Đậu cove luộc", "Đậu & hạt", "Beans, snap, green, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Đậu phộng rang (không muối)", "Đậu & hạt", "Peanuts, all types, dry-roasted, without salt", [G("1 nắm nhỏ (28 g)",28)]),
 ("Hạnh nhân rang", "Đậu & hạt", "Nuts, almonds, dry roasted, without salt added", [G("1 nắm nhỏ (28 g)",28)]),
 ("Hạt điều rang", "Đậu & hạt", "Nuts, cashew nuts, dry roasted, without salt added", [G("1 nắm nhỏ (28 g)",28)]),
 ("Óc chó", "Đậu & hạt", "Nuts, walnuts, english", [G("1 nắm nhỏ (28 g)",28)]),
 ("Mè (vừng) rang", "Đậu & hạt", "Seeds, sesame seeds, whole, roasted and toasted", [G("1 muỗng canh (9 g)",9)]),
 ("Hạt chia", "Đậu & hạt", "Seeds, chia seeds, dried", [G("1 muỗng canh (12 g)",12)]),
 ("Dừa tươi (cùi)", "Đậu & hạt", "Nuts, coconut meat, raw", [G("1 phần (30 g)",30)]),
 # ---- Rau củ ----
 ("Rau lang luộc", "Rau củ", "Sweet potato leaves, cooked, steamed, without salt", [G("1 chén (100 g)",100)]),
 ("Rau chân vịt luộc", "Rau củ", "Spinach, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Cải thìa luộc", "Rau củ", "Cabbage, chinese (pak-choi), cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Cải thảo luộc", "Rau củ", "Cabbage, chinese (pe-tsai), cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Cải xanh luộc", "Rau củ", "Mustard greens, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Cải xoăn (kale) luộc", "Rau củ", "Kale, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Bắp cải sống", "Rau củ", "Cabbage, raw", [G("1 chén (70 g)",70)]),
 ("Bắp cải luộc", "Rau củ", "Cabbage, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Xà lách romaine", "Rau củ", "Lettuce, cos or romaine, raw", [G("1 chén (50 g)",50)]),
 ("Xà lách lá xanh", "Rau củ", "Lettuce, green leaf, raw", [G("1 chén (36 g)",36)]),
 ("Cà chua", "Rau củ", "Tomatoes, red, ripe, raw, year round average", [G("1 quả vừa (120 g)",120)]),
 ("Dưa leo", "Rau củ", "Cucumber, with peel, raw", [G("1 quả vừa (200 g)",200)]),
 ("Cà rốt luộc", "Rau củ", "Carrots, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Bông cải xanh luộc", "Rau củ", "Broccoli, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Súp lơ trắng luộc", "Rau củ", "Cauliflower, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Bí đỏ luộc", "Rau củ", "Pumpkin, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Cà tím luộc", "Rau củ", "Eggplant, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Mướp (sống)", "Rau củ", "Gourd, dishcloth (towelgourd), raw", [G("1 chén (100 g)",100)]),
 ("Khổ qua (mướp đắng) luộc", "Rau củ", "Balsam-pear (bitter gourd), pods, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Bí ngòi luộc", "Rau củ", "Squash, summer, crookneck and straightneck, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Đậu bắp luộc", "Rau củ", "Okra, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Cần tây", "Rau củ", "Celery, raw", [G("1 cọng (40 g)",40)]),
 ("Củ cải trắng sống", "Rau củ", "Radishes, oriental, raw", [G("1 chén (100 g)",100)]),
 ("Măng luộc", "Rau củ", "Bamboo shoots, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Ngó sen luộc", "Rau củ", "Lotus root, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Măng tây luộc", "Rau củ", "Asparagus, cooked, boiled, drained", [G("1 chén (100 g)",100)]),
 ("Củ dền luộc", "Rau củ", "Beets, cooked, boiled, drained", [G("1 củ vừa (100 g)",100)]),
 ("Ớt chuông đỏ", "Rau củ", "Peppers, sweet, red, raw", [G("1 quả (120 g)",120)]),
 ("Nấm hương nấu chín", "Rau củ", "Mushrooms, shiitake, cooked, without salt", [G("1 chén (100 g)",100)]),
 ("Nấm trắng nấu chín", "Rau củ", "Mushrooms, white, cooked, boiled, drained, without salt", [G("1 chén (100 g)",100)]),
 ("Giá đỗ (xanh) sống", "Rau củ", "Mung beans, mature seeds, sprouted, raw", [G("1 chén (100 g)",100)]),
 ("Hành tây", "Rau củ", "Onions, raw", [G("1 củ vừa (110 g)",110)]),
 ("Tỏi", "Rau củ", "Garlic, raw", [G("1 tép (3 g)",3)]),
 ("Gừng tươi", "Rau củ", "Ginger root, raw", [G("1 lát (5 g)",5)]),
 ("Ngò rí", "Rau củ", "Coriander (cilantro) leaves, raw", [G("1 nắm nhỏ (10 g)",10)]),
 ("Húng quế", "Rau củ", "Basil, fresh", [G("1 nắm nhỏ (10 g)",10)]),
 ("Kim chi", "Rau củ", "Cabbage, kimchi", [G("1 chén (150 g)",150)]),
 ("Dưa leo muối", "Rau củ", "Pickles, cucumber, dill or kosher dill", [G("1 quả nhỏ (35 g)",35)]),
 # ---- Trái cây ----
 ("Chuối", "Trái cây", "Bananas, raw", [G("1 quả vừa (100 g)",100)]),
 ("Táo", "Trái cây", "Apples, raw, with skin (Includes", [G("1 quả vừa (180 g)",180)]),
 ("Cam", "Trái cây", "Oranges, raw, all commercial varieties", [G("1 quả vừa (130 g)",130)]),
 ("Quýt", "Trái cây", "Tangerines, (mandarin oranges), raw", [G("1 quả (90 g)",90)]),
 ("Bưởi chùm (hồng)", "Trái cây", "Grapefruit, raw, pink and red, all areas", [G("1/2 quả (120 g)",120)]),
 ("Xoài", "Trái cây", "Mangos, raw", [G("1/2 quả (100 g)",100), G("1 quả (200 g)",200)]),
 ("Đu đủ", "Trái cây", "Papayas, raw", [G("1 chén (140 g)",140)]),
 ("Dứa (thơm)", "Trái cây", "Pineapple, raw, all varieties", [G("1 miếng (100 g)",100)]),
 ("Dưa hấu", "Trái cây", "Watermelon, raw", [G("1 miếng (200 g)",200)]),
 ("Dưa lưới", "Trái cây", "Melons, cantaloupe, raw", [G("1 miếng (150 g)",150)]),
 ("Nho", "Trái cây", "Grapes, red or green (European type", [G("1 chùm nhỏ (100 g)",100)]),
 ("Lê", "Trái cây", "Pears, raw", [G("1 quả vừa (180 g)",180)]),
 ("Bơ (trái)", "Trái cây", "Avocados, raw, all commercial varieties", [G("1/2 quả (100 g)",100)]),
 ("Ổi", "Trái cây", "Guavas, common, raw", [G("1 quả (100 g)",100)]),
 ("Vải", "Trái cây", "Litchis, raw", [G("10 quả (100 g)",100)]),
 ("Nhãn", "Trái cây", "Longans, raw", [G("10 quả (50 g)",50)]),
 ("Mít", "Trái cây", "Jackfruit, raw", [G("1 phần (100 g)",100)]),
 ("Sầu riêng", "Trái cây", "Durian, raw or frozen", [G("1 múi (50 g)",50)]),
 ("Dâu tây", "Trái cây", "Strawberries, raw", [G("1 chén (150 g)",150)]),
 ("Kiwi", "Trái cây", "Kiwifruit, green, raw", [G("1 quả (75 g)",75)]),
 ("Hồng", "Trái cây", "Persimmons, japanese, raw", [G("1 quả (170 g)",170)]),
 ("Mận", "Trái cây", "Plums, raw", [G("1 quả (66 g)",66)]),
 ("Khế", "Trái cây", "Carambola, (starfruit), raw", [G("1 quả (90 g)",90)]),
 ("Hồng xiêm (sapôchê)", "Trái cây", "Sapodilla, raw", [G("1 quả (170 g)",170)]),
 ("Chanh dây", "Trái cây", "Passion-fruit, (granadilla), purple, raw", [G("1 quả (18 g)",18)]),
 ("Việt quất", "Trái cây", "Blueberries, raw", [G("1 chén (150 g)",150)]),
 ("Nho khô", "Trái cây", "Raisins, dark, seedless (Includes", [G("1 nắm nhỏ (28 g)",28)]),
 # ---- Đồ uống ----
 ("Nước dừa tươi", "Đồ uống", "Nuts, coconut water (liquid from coconuts)", [G("1 trái (250 ml)",250)]),
 ("Cà phê đen (không đường)", "Đồ uống", "Beverages, coffee, brewed, prepared with tap water", [G("1 ly (240 ml)",240)]),
 ("Trà xanh (không đường)", "Đồ uống", "Beverages, tea, green, brewed, regular", [G("1 ly (240 ml)",240)]),
 ("Trà đen (không đường)", "Đồ uống", "Beverages, tea, black, brewed, prepared with tap water", [G("1 ly (240 ml)",240)]),
 ("Nước ngọt có gas (cola)", "Đồ uống", "Beverages, carbonated, cola, regular", [G("1 lon (330 ml)",340)]),
 ("Bia", "Đồ uống", "Alcoholic beverage, beer, regular, all", [G("1 lon (330 ml)",356)]),
 ("Rượu vang đỏ", "Đồ uống", "Alcoholic beverage, wine, table, red", [G("1 ly (150 ml)",147)]),
 ("Sữa socola", "Đồ uống", "Milk, chocolate, fluid, commercial, whole, with added vitamin A and vitamin D", [G("1 hộp (180 ml)",185)]),
 # ---- Dầu, gia vị ----
 ("Dầu ăn (đậu nành)", "Dầu & gia vị", "Oil, vegetable, soybean, refined", [G("1 muỗng cà phê (5 g)",4.5), G("1 muỗng canh (14 g)",13.6)]),
 ("Dầu ô liu", "Dầu & gia vị", "Oil, olive, salad or cooking", [G("1 muỗng canh (14 g)",13.5)]),
 ("Đường cát", "Dầu & gia vị", "Sugars, granulated", [G("1 muỗng cà phê (4 g)",4.2), G("1 muỗng canh (12 g)",12.6)]),
 ("Mật ong", "Dầu & gia vị", "Honey", [G("1 muỗng cà phê (7 g)",7), G("1 muỗng canh (21 g)",21)]),
 ("Nước tương (xì dầu)", "Dầu & gia vị", "Soy sauce made from soy and wheat (shoyu)", [G("1 muỗng canh (16 g)",16)]),
 ("Bơ đậu phộng", "Dầu & gia vị", "Peanut butter, smooth style, with salt", [G("1 muỗng canh (16 g)",16)]),
 ("Sốt mayonnaise", "Dầu & gia vị", "Salad dressing, mayonnaise, regular", [G("1 muỗng canh (14 g)",14)]),
 ("Tương cà", "Dầu & gia vị", "Catsup", [G("1 muỗng canh (17 g)",17)]),
 # ---- Bánh kẹo, ăn vặt ----
 ("Socola đen 70–85%", "Bánh kẹo & ăn vặt", "Chocolate, dark, 70-85% cacao solids", [G("1 miếng (20 g)",20)]),
 ("Socola sữa", "Bánh kẹo & ăn vặt", "Candies, milk chocolate", [G("1 thanh nhỏ (40 g)",40)]),
 ("Kem vani", "Bánh kẹo & ăn vặt", "Ice creams, vanilla", [G("1 viên (66 g)",66), G("1 cốc (100 g)",100)]),
 ("Bánh bông lan", "Bánh kẹo & ăn vặt", "Cake, sponge, commercially prepared", [G("1 miếng (60 g)",60)]),
 ("Chả giò / egg roll heo (hâm nóng)", "Bánh kẹo & ăn vặt", "Egg rolls, pork, refrigerated, heated", [G("1 cái (85 g)",85)]),
 ("Khoai tây chiên", "Bánh kẹo & ăn vặt", "Potatoes, french fried, all types, salt added in processing, frozen, home-prepared, oven heated", [G("1 phần (100 g)",100)]),
]

# Món Việt và đồ uống phổ biến: giá trị ƯỚC TÍNH (không có nguồn chuẩn), tính theo 1 khẩu phần.
# Thay đổi nhiều theo quán và công thức, sai số có thể ±25%.
EST = [
 ("Phở bò", "Món Việt (ước tính)", [("1 tô", 450)]),
 ("Phở gà", "Món Việt (ước tính)", [("1 tô", 400)]),
 ("Bún bò Huế", "Món Việt (ước tính)", [("1 tô", 500)]),
 ("Bún riêu", "Món Việt (ước tính)", [("1 tô", 450)]),
 ("Bún thịt nướng", "Món Việt (ước tính)", [("1 tô", 550)]),
 ("Bún chả", "Món Việt (ước tính)", [("1 phần", 600)]),
 ("Hủ tiếu", "Món Việt (ước tính)", [("1 tô", 450)]),
 ("Mì Quảng", "Món Việt (ước tính)", [("1 tô", 500)]),
 ("Cơm tấm sườn bì chả", "Món Việt (ước tính)", [("1 đĩa", 750)]),
 ("Cơm gà", "Món Việt (ước tính)", [("1 đĩa", 600)]),
 ("Bánh mì thịt", "Món Việt (ước tính)", [("1 ổ", 400)]),
 ("Bánh mì trứng ốp la", "Món Việt (ước tính)", [("1 ổ", 350)]),
 ("Bánh cuốn", "Món Việt (ước tính)", [("1 đĩa", 350)]),
 ("Xôi mặn", "Món Việt (ước tính)", [("1 gói", 450)]),
 ("Gỏi cuốn tôm thịt", "Món Việt (ước tính)", [("1 cuốn", 70)]),
 ("Chả giò chiên", "Món Việt (ước tính)", [("1 cái", 100)]),
 ("Bánh xèo", "Món Việt (ước tính)", [("1 cái", 400)]),
 ("Canh chua cá", "Món Việt (ước tính)", [("1 chén", 80)]),
 ("Cháo gà", "Món Việt (ước tính)", [("1 tô", 300)]),
 ("Bò kho (kèm bánh mì)", "Món Việt (ước tính)", [("1 phần", 600)]),
 ("Cá kho tộ", "Món Việt (ước tính)", [("1 phần", 200)]),
 ("Thịt kho trứng", "Món Việt (ước tính)", [("1 phần", 350)]),
 ("Rau muống xào tỏi", "Món Việt (ước tính)", [("1 đĩa", 120)]),
 ("Rau muống luộc", "Món Việt (ước tính)", [("1 đĩa", 40)]),
 ("Mì gói (cả gói, nấu nước)", "Món Việt (ước tính)", [("1 gói", 380)]),
 ("Bánh bao nhân thịt", "Món Việt (ước tính)", [("1 cái", 250)]),
 ("Thanh long", "Trái cây", [("1 trái nhỏ (200 g)", 110)]),
 ("Nước mắm", "Dầu & gia vị", [("1 muỗng canh", 10)]),
 ("Trà sữa trân châu (đường thường)", "Đồ uống", [("1 ly 500 ml", 500)]),
 ("Cà phê sữa đá", "Đồ uống", [("1 ly", 150)]),
 ("Cà phê đen đá (không đường)", "Đồ uống", [("1 ly", 5)]),
 ("Nước mía", "Đồ uống", [("1 ly 300 ml", 200)]),
 ("Sinh tố bơ", "Đồ uống", [("1 ly 350 ml", 300)]),
 ("Chè (các loại)", "Đồ uống", [("1 ly", 300)]),
]

NUT = {"1008": "kcal", "2047": "kcal2", "1003": "p", "1004": "f", "1005": "c"}


def load():
    if not CACHE.exists():
        print("Đang tải", URL, file=sys.stderr)
        urllib.request.urlretrieve(URL, CACHE)
    z = zipfile.ZipFile(CACHE)
    base = [n for n in z.namelist() if n.endswith("/food.csv")][0].rsplit("/", 1)[0]
    rd = lambda n: csv.DictReader(io.TextIOWrapper(z.open(f"{base}/{n}"), encoding="utf-8"))
    foods = [(r["fdc_id"], r["description"]) for r in rd("food.csv")]
    nut = {}
    for r in rd("food_nutrient.csv"):
        k = NUT.get(r["nutrient_id"])
        if k:
            nut.setdefault(r["fdc_id"], {})[k] = float(r["amount"])
    return foods, nut


def main():
    foods, nut = load()
    out, bad = [], 0
    for vn, cat, prefix, portions in SPEC:
        hits = [(i, d) for i, d in foods if d == prefix] or [(i, d) for i, d in foods if d.startswith(prefix)]
        if not hits:
            print("KHÔNG TÌM THẤY:", vn, "|", prefix)
            bad += 1
            continue
        fid, desc = hits[0]
        n = nut.get(fid, {})
        kcal = n.get("kcal", n.get("kcal2"))
        if kcal is None:
            print("THIẾU KCAL:", vn, desc)
            bad += 1
            continue
        out.append({"id": "u" + fid, "vn": vn, "cat": cat, "kcal": round(kcal, 1),
                    "p": round(n.get("p", 0), 1), "f": round(n.get("f", 0), 1), "c": round(n.get("c", 0), 1),
                    "portions": [[l, g] for l, g in portions], "src": "usda", "fdc": int(fid), "en": desc})
    for i, (vn, cat, fixed) in enumerate(EST, 1):
        out.append({"id": f"e{i}", "vn": vn, "cat": cat, "fixed": [[l, k] for l, k in fixed], "src": "est"})
    meta = {"source": "USDA FoodData Central, SR Legacy (April 2018), CC0 1.0",
            "url": "https://fdc.nal.usda.gov/",
            "note": "Giá trị USDA tính trên 100 g phần ăn được. Mục src=est là ước tính."}
    path = ROOT / "data" / "foods.json"
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps({"meta": meta, "foods": out}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Đã ghi {len(out)} mục ({sum(1 for x in out if x['src'] == 'usda')} từ USDA) -> {path}. Lỗi: {bad}")
    if "-v" in sys.argv:
        for x in out:
            if x["src"] == "usda":
                print(f"{x['vn']:<36} {x['kcal']:>6} P{x['p']:>5} F{x['f']:>5} C{x['c']:>5}  {x['en'][:60]}")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
