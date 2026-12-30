# ☀️ 太陽能智慧節能小屋

> 115 學年度「無線通訊」期末專題｜國立彰化師範大學
> 組員：**廖永煬、陳奎佑**
> 實作主題：居家節能與家用電器控制（以 [jlpan0126/VictronMPPT-ESPHOME](https://github.com/jlpan0126/VictronMPPT-ESPHOME) 為基礎）

用 **ESPHome** 把三塊微控制器接上 Wi-Fi：一塊讀取 Victron 太陽能控制器（MPPT）的電池與發電數據，一塊量測天空照度，第三塊當作「小屋」的應用板，依照電池電量、照度、室內亮暗與溫度，自動控制照明、風扇與指示燈，並提供一個中文統整儀表板。

---

## 目錄

1. [成果展示](#成果展示)
2. [系統架構](#系統架構)
3. [硬體清單](#硬體清單)
4. [接線](#接線)
5. [開發環境與燒錄](#開發環境與燒錄)
6. [檔案結構](#檔案結構)
7. [功能說明](#功能說明)
8. [量測結果](#量測結果)
9. [遇到的問題與解決方式](#遇到的問題與解決方式)
10. [已知限制](#已知限制)
11. [參考資料與致謝](#參考資料與致謝)

---

## 成果展示

**Demo 影片：** https://youtu.be/5CSICIBpKXc

[![Demo 影片](https://img.youtube.com/vi/5CSICIBpKXc/hqdefault.jpg)](https://youtu.be/5CSICIBpKXc)

| 系統全貌 | 即時曲線圖（第一次量測） |
|:---:|:---:|
| <img src="docs/images/m1_system_top.jpg" width="420"> | <img src="docs/images/m1_realtime_chart.jpg" width="420"> |

| 應用板統整儀表板 | |
|:---:|:---:|
| <img src="docs/images/dashboard_1.png" width="420"> | <img src="docs/images/dashboard_2.png" width="420"> |

---

## 系統架構

```mermaid
flowchart LR
    PV[太陽能板] --> MPPT[Victron SmartSolar<br>MPPT 100/20]
    MPPT <--> BAT[鉛酸電池<br>YUASA NP1.2-12]
    MPPT -- VE.Direct TX --> D1[D1 mini ESP8266<br>vtsmartsolar]
    LDR1[光敏電阻] --> ESP32A[ESP32<br>lightcontroller<br>+ LCD 1602]
    D1 -- Wi-Fi REST --> HOME[ESP32-S<br>smarthome 應用板]
    ESP32A -- Wi-Fi REST --> HOME
    D1 -- SSE --> PC[電腦瀏覽器<br>realtime_chart.html]
    ESP32A -- SSE --> PC
    HOME --> LOAD[照明 LED／風扇／<br>發電紅綠燈／RGB 電量燈]
    PHONE[手機/電腦] -- 儀表板 --> HOME
```

<img src="docs/images/diagram_block.png" width="800">

*系統方塊圖（實線＝有線訊號／電力，虛線＝Wi-Fi）*

| 板子 | 主機名稱 | 韌體 | 負責 |
|---|---|---|---|
| D1 mini（ESP8266） | `vtsmartsolar` | `firmware/Victron-ESP8266-final.yaml` | 透過 VE.Direct 讀 MPPT：電池電壓／電流、太陽能板電壓／功率、充電狀態；低電量警示 |
| ESP32 | `lightcontroller` | `firmware/esp32-final.yaml` | 光敏電阻估算照度（lux），LCD 1602 顯示時間與照度 |
| 改進後的 ESP32（ESP32-S + KEYES 擴充板） | `smarthome` | `firmware/smarthome.yaml` + `dashboard.js` + `smarthome_mdns.h` | 讀取前兩塊板子的數據，控制家電負載，提供中文儀表板 |

三塊板子都連同一個 Wi-Fi（設定了兩組網路：宿舍路由器與手機熱點，哪個有就連哪個），彼此用 ESPHome 內建網頁伺服器的 REST 介面（`/sensor/<名稱>`）與 Server-Sent Events（`/events`）交換資料，**不需要 MQTT 或 Home Assistant**。

---

## 硬體清單

| 類別 | 元件 |
|---|---|
| 太陽能 | 太陽能板、Victron SmartSolar MPPT 100/20、YUASA NP1.2-12 鉛酸電池（12V 1.2Ah）、VE.Direct 線 |
| 監測板 | WeMos D1 mini（ESP8266）、ESP32 開發板、光敏電阻模組、LCD 1602（PCF8574 I²C，位址 0x27）、麵包板 |
| 應用板 | ESP32-S（NodeMCU-32S）+ KEYES 擴充板、HC-SR501 PIR、光敏電阻模組、DHT11、L9110S 馬達驅動＋小風扇、紅黃綠 LED（聖誕樹造型）、HW-478 RGB LED、白光 LED、電阻（330Ω／470Ω） |
| 其他 | Micro-USB／USB **資料傳輸線**（不能只是充電線） |

MPPT 設定（VictronConnect）：電池類型 **Factory default（14.4V／13.8V）**、最大充電電流 **1A**（MPPT 可設定的最小值，配合 1.2Ah 小電池）、均衡充電關閉。

---

## 接線

### 量測端：MPPT、D1 mini、講義主體的 ESP32

<img src="docs/images/schematic_measurement.png" width="800">

#### D1 mini ↔ MPPT（VE.Direct）

| VE.Direct 腳位 | 接到 D1 mini |
|---|---|
| Pin 1 GND | G |
| Pin 3 TX | 經 10kΩ／20kΩ 分壓 → D7（RX） |
| Pin 2、Pin 4 | 不接 |

- D1 mini **一定要另外接 USB 供電**。只接 VE.Direct 時，TX 訊號會讓板子「幽靈供電」（3V3 腳只剩約 2.5V），看起來有亮燈但無法正常運作。
- TX 經 R1 10kΩ（串聯）、R2 20kΩ（對地）分壓，把 5V 降到約 3.3V 再進 D7。
- 低電量警示燈使用板載 LED（D4，低電位點亮）。

#### 講義主體的 ESP32（lightcontroller）

| 元件 | 腳位 |
|---|---|
| 光敏電阻 AO | GPIO39 |
| LCD 1602 SDA／SCL | GPIO21／GPIO22 |
| WS2812 燈條（8 顆，助教原始設定；電路圖未畫） | GPIO3 |

### 改進後的 ESP32（smarthome）

<img src="docs/images/schematic_smarthome.png" width="800">


| 元件 | 腳位 | 說明 |
|---|---|---|
| PIR HC-SR501 | GPIO13 | 3.3V 供電 |
| 光敏電阻模組 AO | GPIO36 | **只能接 3.3V**；這顆模組越亮電壓越高 |
| DHT11 | GPIO25 | 3.3V 供電 |
| 照明 LED | GPIO19 | 串 470Ω |
| L9110S 風扇 | A-IB → GPIO21（PWM）、A-IA → GPIO22（固定低電位） | VCC 接 5V，馬達端並聯 100～470µF 電容 |
| 發電紅綠燈 | 紅 GPIO23、黃 GPIO26、綠 GPIO27 | 各串 470Ω |
| RGB 電量燈 | R GPIO16、G GPIO17、B GPIO18 | 各串 330Ω |

---

## 開發環境與燒錄

| 項目 | 版本／說明 |
|---|---|
| Python | **3.12**（3.14 無法安裝 ESPHome 相依套件） |
| ESPHome | **2024.6.6**（固定版本，見下表） |
| Git | 必裝：`external_components` 要從 GitHub 下載 Victron 元件 |
| USB 驅動 | D1 mini 為 CH340 |

```bash
# Windows（PowerShell）
py -3.12 -m venv C:\esphome
C:\esphome\Scripts\activate
pip install esphome==2024.6.6

cd firmware
copy ..\secrets.example.yaml secrets.yaml   # 填入自己的 Wi-Fi
esphome run Victron-ESP8266-final.yaml      # D1 mini
esphome run esp32-final.yaml                # lightcontroller
esphome run smarthome.yaml                  # 應用板
```

第一次燒錄用 USB，之後可以透過 Wi-Fi（OTA）更新。ESP32 若卡在 `Connecting...`，按住板子上的 **BOOT** 鍵直到開始上傳。

**ESPHome 版本相容性（實測）**

| 版本 | 結果 |
|---|---|
| 2024.6.6 ～ 2025.10.5 | ✅ 可編譯 |
| 2025.12 以後 | ❌ Victron 外部元件出現 `TEXT_SENSOR_SCHEMA` 錯誤 |
| 2026.2 以後 | ❌ 另外 `neopixelbus` 要求 Arduino framework |

> 舊教材裡 `esphome: platform: ESP8266` 的寫法在 2024.6.6 已移除，本專案改用 `esp8266: board: d1_mini`。

---

## 檔案結構

```
solar-smart-home/
├── README.md
├── secrets.example.yaml          # Wi-Fi 設定範本（複製成 firmware/secrets.yaml 再填）
├── .gitignore
├── firmware/
│   ├── Victron-ESP8266-final.yaml   # D1 mini：讀 MPPT＋低電量警示
│   ├── esp32-final.yaml             # ESP32：照度＋LCD
│   ├── smarthome.yaml               # 應用板主程式
│   ├── dashboard.js                 # 應用板中文儀表板（web_server js_include）
│   └── smarthome_mdns.h             # 限時 mDNS 查詢（避免看門狗重開機）
├── tools/
│   ├── realtime_chart.html          # 兩塊板子的即時曲線圖＋CSV 匯出
│   ├── windows_record.js            # 助教提供的瀏覽器 console 紀錄程式
│   └── analyze.py                   # 量測資料分析與畫圖
├── data/                            # 三次量測原始 CSV
└── docs/images/                     # 照片、截圖、分析圖
```

---

## 功能說明

### 必做：太陽能系統量測

- **D1 mini** 讀取 MPPT：電池電壓、電池電流、太陽能板電壓、太陽能板功率、充電狀態、負載輸出等。
- MPPT 沒有直接給太陽能板電流，因此用 **板電流 = 板功率 ÷ 板電壓** 計算（板電壓 < 0.5V 時視為 0）。
- **ESP32** 以光敏電阻估算照度：`lux = 10000 / (V×10)^(4/3)`，並在 LCD 顯示時間（SNTP，Asia/Taipei）與照度。

### 加分 1：移動平均

- D1 mini：太陽能板功率、電池電壓各另外輸出一組 **60 筆滑動平均**（每 5 筆更新一次）。
- ESP32：另外輸出「60 秒平均照度」。

### 加分 2：即時曲線圖與資料紀錄（`tools/realtime_chart.html`）

- 用瀏覽器直接開啟，輸入兩塊板子的位址即可，不需安裝任何軟體。
- 以 SSE 同時接收兩塊板子的資料，5 秒收不到時自動改用 REST 輪詢。
- 每秒取樣一次，畫出「照度 vs 太陽能板功率」雙 Y 軸曲線。
- 一鍵匯出合併後的 CSV：時間、照度、板電壓、板電流（P÷V）、板功率、電池電壓、電池電流。

### 加分 3：低電量警示與保護

- **D1 mini**：網頁上可調整「Low battery threshold」（10.5～13.0V，預設 11.8V，斷電後保留）；電池電壓低於門檻持續 10 秒 → 板載 LED 亮起並在 log 留下警告。
- **應用板**：低於低電量門檻（C12）→ 自動關閉風扇、照明、發電紅綠燈；電壓回升到「門檻 + 0.5V」才恢復（遲滯，避免在門檻附近反覆開關）。

### 延伸：smarthome 應用板

| 功能 | 行為 |
|---|---|
| 節能照明 | 自動模式下，光敏電壓低於「天暗門檻」（A4，預設 1.5V）持續 2 秒才開燈，室內亮就關燈；低電量時一律關閉（手動模式也一樣） |
| 溫控風扇 | 溫度 ≥ 起轉溫度（預設 24°C）開始轉，越熱越快，≥ 全速溫度（預設 35°C）全速；降到起轉溫度 −1°C 才關；有軟啟動（每 2 秒最多加 25%） |
| 發電紅綠燈 | 依照度：< 800 lux 紅燈＝不發電、800～1500 lux 黃燈＝微弱發電、≥ 1500 lux 綠燈＝發電充足（800 lux 來自實測，見下方量測結果） |
| RGB 電量燈 | 優先順序：有人（PIR）紅色閃爍 → 低電量黃色呼吸 → 低於高電量門檻（C15，預設 12.4V）藍色呼吸 → 綠色恆亮 |
| 模擬模式 | 展示用：開啟後改用滑桿上的模擬電壓判斷低電量，不必真的把電池放到沒電 |
| 連線偵測 | 15 秒內沒有讀到資料就判定該板離線；mDNS 查詢限時 1 秒，查到 IP 後直接連線，20 秒失敗會重新查 |
| 中文儀表板 | 打開 `http://smarthome.local` 即可看到；所有門檻都能在網頁上調整並自動儲存。原始 ESPHome 頁面：網址加 `#raw` |

> 儀表板上的門檻數值都可以自行調整，截圖中的數值不一定是程式預設值。

---

## 量測結果

2026/12/24 在彰化師範大學分三個地點各量測 20 分鐘，每秒一筆。

| | 第一次 | 第二次 | 第三次 |
|---|---|---|---|
| 地點 | 九宿走廊陽台 | 九宿房間內 | 十宿門口 |
| 時間 | 14:58～15:18 | 15:57～16:17 | 16:43～17:03 |
| 照度（中位數） | 2801 lux（838～3571） | 321 lux（319～337） | 669 lux（1181 → 491） |
| 板功率 | 平均 3.97 W，最高 6 W | 全程 0 W | 平均 0.62 W，最高 7 W |
| 有發電的時間 | 96.5% | 0% | 19.4% |
| 電池電壓 | 12.07 → 12.47 V（充電中） | 11.67 → 11.52 V | 11.8 → 11.31 V |
| 電池電流（中位數） | +0.10 A | −0.13 A | −0.18 A |

| 照片 | 第一次 | 第二次 | 第三次 |
|---|---|---|---|
| 現場 | <img src="docs/images/m1_setup.jpg" width="260"> | <img src="docs/images/m2_setup.jpg" width="260"> | <img src="docs/images/m3_setup.jpg" width="260"> |
| 曲線 | <img src="docs/images/m1_realtime_chart.jpg" width="260"> | <img src="docs/images/m2_realtime_chart.jpg" width="260"> | <img src="docs/images/m3_realtime_chart.jpg" width="260"> |

<img src="docs/images/chart_timeseries.png" width="760">

<img src="docs/images/chart_lux_vs_power.png" width="760">

### 觀察

1. **約 800 lux 是發電門檻。** 第三次量測傍晚照度一路下降，大約降到 770 lux（16:48 左右）之後功率就一直是 0；散佈圖中 800 lux 以下沒有任何發電點。應用板的紅綠燈因此以 800 lux 為「不發電」門檻。
2. **MPPT 要求板電壓比電池高約 5V 才充電。** 室內時板電壓只有約 6.7～7.3V，遠低於約 17V 的啟動條件，所以照度雖不是零但完全不發電。
3. **功率只有幾瓦。** 充電電流被設定在 1A（配合 1.2Ah 電池），加上 MPPT 回報的功率是整數瓦，所以曲線呈階梯狀，最高約 6～7W。
4. **沒發電時電池會持續放電。** MPPT 的 LOAD 輸出開著時約耗 0.1～0.18A，第二、三次量測電池電壓都在下降。
5. **光敏電阻有下限。** 室內時 ADC 接近飽和（約 3.1V），換算後停在 319.1 lux，第二次量測有 551 筆是這個值，實際照度可能更低。

### 資料清理

- VE.Direct 偶爾有字元遺失（例如 12.5 被讀成 1.25），分析時把 **電池電壓 < 10V** 的資料視為無效。三次量測的無效比例分別為 20.3%、0%、0.76%。
- 第一、二次的 CSV 曾用 Excel 開啟再儲存，時間只剩到「分」；分析時依每秒一筆推算經過時間。第一次中間約有 3 分鐘缺資料，所以圖上曲線比較短。

重現分析圖：

```bash
pip install pandas matplotlib
python tools/analyze.py
```

---

## 遇到的問題與解決方式

| 問題 | 原因 | 解決 |
|---|---|---|
| `pip install esphome` 失敗 | Python 3.14 太新 | 改用 Python 3.12 虛擬環境 |
| 新版 ESPHome 編譯錯誤 | Victron 外部元件與新版不相容 | 固定使用 ESPHome 2024.6.6 |
| `external_components` 下載失敗 | 沒裝 Git | 安裝 Git |
| 電腦找不到 COM port | 用到只能充電的 USB 線 | 換成資料傳輸線 |
| D1 mini 沒接 USB 卻有亮燈、但不正常 | VE.Direct TX 造成幽靈供電（約 2.5V） | 一定要接 USB 供電 |
| 讀到的電池數值偶爾錯誤 | 硬體 UART 同時被 log 使用、ESP8266 記憶體不足 | `logger: baud_rate: 0`、Victron log 等級改 ERROR，並加 Heap free 監看 |
| LCD 顯示 `no i2c devices` | 杜邦線接觸不良 | 重新插好後偵測到 0x27 |
| LCD 時間顯示 08:0x 01-01 | 連到的 Wi-Fi 沒有網際網路，SNTP 無法校時 | 連能上網的網路（例如手機熱點） |
| 手機熱點連不上（4-Way Handshake Timeout） | 密碼打錯 | 修正 secrets.yaml |
| 應用板卡住後被看門狗重開機 | 查詢 `.local` 名稱時等太久 | `smarthome_mdns.h` 限時 1 秒查詢，並且每 2 秒只發一個請求 |

---

## 已知限制

- 光敏電阻只能估算照度，不是校正過的照度計；室內低照度時會停在 319.1 lux。
- 量測只有一天、三個地點，沒有記錄每次的天氣與溫度（第一次約 26°C、多雲時晴）。
- 風扇出力上限設為 30%（減少 USB 供電壓降），部分馬達在低出力時可能推不動，需要調高 `max_power`。
- OTA 密碼目前是範例值 `pass`，實際使用請改掉。
- `lightcontroller` 原本助教的自動開燈繼電器功能保留為註解，未在本專題使用。

---

## 參考資料與致謝

- [jlpan0126/VictronMPPT-ESPHOME](https://github.com/jlpan0126/VictronMPPT-ESPHOME)：Victron VE.Direct ESPHome 元件與範例
- [ESPHome 官方文件](https://esphome.io/)
- 課程「居家節能與家用電器控制」實作講義，以及授課教授與助教提供的範例程式（`esp32.yaml`、`windows_record`）
