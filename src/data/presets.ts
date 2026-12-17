import type { OSId } from "@/lib/store";

export interface DevicePreset {
  id: string;
  category: "desktop" | "mobile";
  name: string;
  os: OSId;
  userAgent: string;
  resolution: string;
  platform: string;
  gpu: string;
  cpu: number;
  ram: number;
  touchPoints: number;
}

export interface GeoLocationPreset {
  id: string;
  country: string;
  region: string;
  neighborhoods: string[];
  timezone: string;
  language: string;
  carriers: string[];
}

export const DEVICE_PRESETS: DevicePreset[] = [
  { id: "win-xp", category: "desktop", name: "Windows XP SP3", os: "windows", userAgent: "Mozilla/5.0 (Windows NT 5.1; rv:52.0) Gecko/20100101 Firefox/52.0", resolution: "1024x768", platform: "Win32", gpu: "Intel GMA 950", cpu: 2, ram: 2, touchPoints: 0 },
  { id: "win-7", category: "desktop", name: "Windows 7 Ultimate (64-bit)", os: "windows", userAgent: "Mozilla/5.0 (Windows NT 6.1; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.36", resolution: "1366x768", platform: "Win32", gpu: "NVIDIA GeForce GTX 650", cpu: 4, ram: 8, touchPoints: 0 },
  { id: "win-8-1", category: "desktop", name: "Windows 8.1 Pro", os: "windows", userAgent: "Mozilla/5.0 (Windows NT 6.3; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.36", resolution: "1600x900", platform: "Win32", gpu: "Intel HD Graphics 4600", cpu: 4, ram: 8, touchPoints: 0 },
  { id: "win-10", category: "desktop", name: "Windows 10 Pro (22H2)", os: "windows", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36", resolution: "1920x1080", platform: "Win32", gpu: "NVIDIA GeForce GTX 1660 Ti", cpu: 8, ram: 16, touchPoints: 0 },
  { id: "win-11", category: "desktop", name: "Windows 11 Pro (24H2)", os: "windows", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Safari/537.36", resolution: "2560x1440", platform: "Win32", gpu: "NVIDIA GeForce RTX 4060", cpu: 16, ram: 32, touchPoints: 0 },
  { id: "mac-sonoma", category: "desktop", name: "macOS 14 Sonoma (Apple M2)", os: "macos", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36", resolution: "2560x1600", platform: "MacIntel", gpu: "Apple M2", cpu: 8, ram: 16, touchPoints: 0 },
  { id: "mac-sequoia", category: "desktop", name: "macOS 15 Sequoia (Apple M4)", os: "macos", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15", resolution: "3024x1964", platform: "MacIntel", gpu: "Apple M4 Pro", cpu: 12, ram: 32, touchPoints: 0 },
  { id: "linux-ubuntu", category: "desktop", name: "Ubuntu 24.04 LTS", os: "linux", userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36", resolution: "1920x1080", platform: "Linux x86_64", gpu: "Mesa Intel UHD Graphics", cpu: 8, ram: 16, touchPoints: 0 },
  { id: "mob-s25u", category: "mobile", name: "Samsung Galaxy S25 Ultra", os: "linux", userAgent: "Mozilla/5.0 (Linux; Android 15; SM-S938B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Mobile Safari/537.36", resolution: "412x915", platform: "Linux armv8l", gpu: "Adreno (TM) 830", cpu: 8, ram: 12, touchPoints: 5 },
  { id: "mob-s24u", category: "mobile", name: "Samsung Galaxy S24 Ultra", os: "linux", userAgent: "Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36", resolution: "412x915", platform: "Linux armv8l", gpu: "Adreno (TM) 750", cpu: 8, ram: 12, touchPoints: 5 },
  { id: "mob-ip16pm", category: "mobile", name: "iPhone 16 Pro Max (iOS 18)", os: "macos", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1", resolution: "440x956", platform: "iPhone", gpu: "Apple GPU", cpu: 6, ram: 8, touchPoints: 5 },
  { id: "mob-ip15", category: "mobile", name: "iPhone 15 Pro (iOS 17)", os: "macos", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1", resolution: "393x852", platform: "iPhone", gpu: "Apple GPU", cpu: 6, ram: 8, touchPoints: 5 },
  { id: "mob-xiaomi", category: "mobile", name: "Xiaomi 14 Ultra", os: "linux", userAgent: "Mozilla/5.0 (Linux; Android 14; 24030PN60G) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36", resolution: "412x915", platform: "Linux armv8l", gpu: "Adreno (TM) 750", cpu: 8, ram: 16, touchPoints: 5 },
  { id: "mob-pixel9", category: "mobile", name: "Google Pixel 9 Pro", os: "linux", userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 9 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Mobile Safari/537.36", resolution: "412x915", platform: "Linux armv8l", gpu: "Mali-G715", cpu: 8, ram: 16, touchPoints: 5 },
];

export const GEO_NETWORKS: GeoLocationPreset[] = [
  { id: "ps-hebron", country: "فلسطين", region: "الخليل (يطا، دورا، حلحول، الظاهرية، المدينة)", neighborhoods: ["وسط البلد", "يطا", "دورا", "حلحول", "الظاهرية", "بني نعيم", "إذنا", "سعير", "تفوح"], timezone: "Asia/Hebron", language: "ar-PS", carriers: ["جوال Jawwal 5G/4G", "أوريدو Ooredoo فلسطين", "حضارة Hadara Fiber", "مدى Mada", "بالتل Paltel"] },
  { id: "ps-ramallah", country: "فلسطين", region: "رام الله والبيرة والقدس", neighborhoods: ["الماصيون", "البيرة", "بيتونيا", "القدس - شعفاط", "بيت حنينا", "بيرزيت"], timezone: "Asia/Hebron", language: "ar-PS", carriers: ["جوال Jawwal", "أوريدو Ooredoo", "حضارة Hadara", "مدى Mada"] },
  { id: "ps-nablus", country: "فلسطين", region: "نابلس وجنين وطولكرم وقلقيلية", neighborhoods: ["رفيديا", "وسط نابلس", "جنين", "طولكرم", "قلقيلية", "سلفيت"], timezone: "Asia/Hebron", language: "ar-PS", carriers: ["جوال Jawwal", "أوريدو Ooredoo", "حضارة Hadara", "مدى Mada"] },
  { id: "ps-gaza", country: "فلسطين", region: "غزة وخانيونس ورفح", neighborhoods: ["الرمال", "تل الهوا", "خانيونس", "رفح", "دير البلح"], timezone: "Asia/Gaza", language: "ar-PS", carriers: ["جوال Jawwal", "أوريدو Ooredoo", "فيوجن Fusion", "بالتل Paltel"] },
  { id: "jo-amman", country: "الأردن", region: "عمّان وإربد والزرقاء", neighborhoods: ["عبدون", "الصويفية", "الجبيهة", "إربد", "الزرقاء", "العقبة"], timezone: "Asia/Amman", language: "ar-JO", carriers: ["زين Zain JO 5G", "أورنج Orange JO", "أمنية Umniah"] },
  { id: "sa-riyadh", country: "السعودية", region: "الرياض وجدة والدمام", neighborhoods: ["العليا", "النخيل", "الملقا", "جدة - الروضة", "الدمام", "مكة المكرمة"], timezone: "Asia/Riyadh", language: "ar-SA", carriers: ["STC 5G", "موبايلي Mobily 5G", "زين Zain KSA", "سلام Salam Fiber"] },
  { id: "ae-dubai", country: "الإمارات", region: "دبي وأبوظبي والشارقة", neighborhoods: ["داون تاون دبي", "دبي مارينا", "الخالدية - أبوظبي", "الشارقة"], timezone: "Asia/Dubai", language: "ar-AE", carriers: ["اتصالات e& 5G", "دو du 5G", "فيرجن موبايل"] },
  { id: "eg-cairo", country: "مصر", region: "القاهرة والجيزة والإسكندرية", neighborhoods: ["المعادي", "مدينة نصر", "التجمع الخامس", "الزمالك", "الدقي", "الإسكندرية"], timezone: "Africa/Cairo", language: "ar-EG", carriers: ["WE المصرية للاتصالات", "فودافون مصر Vodafone", "أورنج مصر Orange", "اتصالات مصر e&"] },
  { id: "qa-doha", country: "قطر", region: "الدوحة والريان والوكرة", neighborhoods: ["الدفنة", "اللؤلؤة", "لوسيل", "الريان", "الوكرة"], timezone: "Asia/Qatar", language: "ar-QA", carriers: ["أوريدو Ooredoo Qatar 5G", "فودافون قطر Vodafone"] },
  { id: "tr-istanbul", country: "تركيا", region: "إسطنبول وأنقرة وإزمير", neighborhoods: ["تقسيم", "شيشلي", "الفاتح", "كاديكوي", "أنقرة"], timezone: "Europe/Istanbul", language: "tr-TR", carriers: ["Turkcell 5G", "Vodafone TR", "Türk Telekom"] },
  { id: "us-ny", country: "الولايات المتحدة", region: "نيويورك وكاليفورنيا وتكساس", neighborhoods: ["Manhattan", "Brooklyn", "Los Angeles", "San Francisco", "Houston"], timezone: "America/New_York", language: "en-US", carriers: ["Verizon 5G", "AT&T Fiber", "T-Mobile 5G", "Comcast Xfinity"] },
  { id: "gb-london", country: "بريطانيا", region: "لندن ومانشستر وبرمنغهام", neighborhoods: ["Westminster", "Canary Wharf", "Camden", "Manchester", "Birmingham"], timezone: "Europe/London", language: "en-GB", carriers: ["EE 5G", "Vodafone UK", "O2 UK", "BT Fiber"] },
  { id: "de-berlin", country: "ألمانيا", region: "برلين وميونخ وفرانكفورت", neighborhoods: ["Mitte", "Kreuzberg", "Munich", "Frankfurt", "Hamburg"], timezone: "Europe/Berlin", language: "de-DE", carriers: ["Deutsche Telekom", "Vodafone DE", "O2 Germany"] },
];
