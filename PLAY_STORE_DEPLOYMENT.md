# 📱 Play Store'a Yayınlama Rehberi

## 🎯 Adım 1: APK/AAB Dosyası Oluşturma

### Expo ile Build (EAS Build)

```bash
# 1. EAS CLI'yi yükle
npm install -g eas-cli

# 2. Expo hesabınla giriş yap
eas login

# 3. Projeyi yapılandır
cd /app/frontend
eas build:configure

# 4. Android Production Build
eas build --platform android --profile production
```

**Build profilleri (eas.json):**
- `development`: Test için
- `preview`: İç test
- `production`: Play Store için

---

## 🏪 Adım 2: Play Console Kurulumu

### 2.1 Developer Hesabı Oluştur
1. [Google Play Console](https://play.google.com/console) → Kayıt ol
2. **25$ tek seferlik ücret** öde
3. Geliştirici hesabını doğrula

### 2.2 Uygulama Oluştur
1. **"Uygulama oluştur"** butonuna tıkla
2. Bilgileri doldur:
   - **Uygulama adı**: Mobil Diyetisyen
   - **Varsayılan dil**: Türkçe
   - **Uygulama türü**: Uygulama
   - **Ücretsiz mi**: Hayır (80 TL/ay abonelik)

---

## 💳 Adım 3: Abonelik Ayarları (80 TL/ay)

### 3.1 Ürün ID Oluştur
1. Play Console → **Gelir → Ürünler → Abonelikler**
2. **"Abonelik oluştur"** tıkla
3. Bilgileri gir:
   - **Ürün ID**: `premium_monthly_80tl` ⚠️ (Koddaki ile aynı olmalı)
   - **Ad**: Premium Üyelik
   - **Açıklama**: AI destekli kişisel diyetisyen, tüm özelliklere erişim
   - **Fiyat**: 80 TRY (Türk Lirası)
   - **Faturalandırma dönemi**: 1 ay
   - **Deneme süresi**: 0 gün (isteğe bağlı)

### 3.2 Temel Planlar
- **Yenileme**: Otomatik (her ay)
- **Grace period**: 3 gün (önerilen)

---

## 📦 Adım 4: AAB Dosyasını Yükle

### 4.1 Internal Testing (İlk Test)
1. Play Console → **Test → Internal testing**
2. **"Yeni sürüm oluştur"** tıkla
3. AAB dosyasını sürükle-bırak
4. **Sürüm notları** ekle:
```
İlk sürüm:
- AI destekli beslenme planları
- Duygusal destek chatbot
- Aralıklı oruç takibi
- Su içme hatırlatıcısı
- Ne istersen onu ye
- Buzdolabımla diyet
- Ödem atıcı besinler
```

### 4.2 Test Kullanıcıları Ekle
1. **Email adresleri** ekle (kendiniz dahil)
2. Test linkini kullanıcılara gönder
3. Uygulamayı test et

---

## 🎨 Adım 5: Store Listing (Mağaza Sayfası)

### 5.1 Uygulama Bilgileri
```
Başlık: Mobil Diyetisyen - AI Destekli
Kısa açıklama (80 karakter):
AI ile kişiselleştirilmiş diyet, duygusal destek ve sağlıklı yaşam rehberi

Tam açıklama:
🌊 Mobil Diyetisyen - AI Destekli Kişisel Diyetisyeniniz

Sağlıklı yaşam ve ideal kiloya ulaşmak için yapay zeka destekli en kapsamlı mobil uygulama!

✨ ÖZELLİKLER:
🍽️ 7 Günlük Özel Beslenme Planları - Her gün farklı, tekrar yok
🤖 AI Yemek Analizi - Fotoğrafla kalori ve besin değeri analizi
💬 Duygusal Destek Chatbot - Duygusal yeme ile başa çıkma
🍕 Ne İstersen Onu Ye - Canın çeken yiyecek için sağlıklı alternatif
🍳 Buzdolabımla Diyet - Elindeki malzemelerle sağlıklı öğün
💧 Ödem Atıcı Besinler - Çaylar, probiyotikler, beslenme rehberi
⏱️ Aralıklı Oruç Takibi - Timer ve yağ yakım bildirimleri
💧 Su İçme Hatırlatıcısı - Kiloya özel su takibi
🏋️ Egzersiz Programları - Kategorize edilmiş videolu egzersizler
🎯 Motivasyon Galerisi - Hedef vücut görselleri
🌍 Çoklu Dil - Türkçe, İngilizce, Almanca

💳 ABONELİK:
Premium üyelik: 80 TL/ay
- Sınırsız AI analizi
- Kişiselleştirilmiş planlar
- Duygusal destek 7/24
- Tüm özellikler

🔒 GÜVENLİK:
- Verileriniz güvende
- KVKK uyumlu
- 3D Secure ödeme
```

### 5.2 Ekran Görüntüleri (Gerekli)
**Minimum 2, maksimum 8 adet:**
- Boyut: 1080x1920 (telefon) veya 1920x1080 (tablet)
- Format: PNG veya JPG

**Önerilen ekranlar:**
1. Welcome ekranı (deniz teması)
2. Beslenme planları
3. AI Yemek analizi
4. Duygusal destek chatbot
5. Ne istersen onu ye
6. Buzdolabımla diyet
7. Ödem atıcı besinler
8. Oruç takibi

### 5.3 Uygulama İkonu
- Boyut: 512x512 piksel
- Format: PNG (şeffaf arka plan)

### 5.4 Öne Çıkan Grafik
- Boyut: 1024x500 piksel
- Uygulama başlığını ve ana özelliği göster

---

## 📝 Adım 6: İçerik Derecelendirmesi

1. **Anket** doldur:
   - Şiddet içeriği: Hayır
   - Cinsel içerik: Hayır
   - Küfür: Hayır
   - Alkol/uyuşturucu: Hayır
   - Sağlık/fitness: Evet ✓

2. Derecelendirme: **Herkes (Everyone)**

---

## 🎯 Adım 7: Hedef Kitle ve İçerik

### 7.1 Hedef Yaş
- **13 yaş ve üzeri** (öneri)
- Çocuklara yönelik değil

### 7.2 Veri Güvenliği
**Toplanan Veriler:**
- ✅ Kişisel bilgiler (kilo, boy, yaş)
- ✅ Sağlık verileri (beslenme, egzersiz)
- ✅ Finansal bilgiler (abonelik ödemeleri)

**Veri Kullanımı:**
- Uygulama işlevselliği
- Kişiselleştirme
- Analytics (isteğe bağlı)

**Veri Güvenliği:**
- Şifreleme (transit ve rest)
- Kullanıcı veri silebilir
- KVKK uyumlu

---

## 🚀 Adım 8: Production'a Geç

### 8.1 Internal Test'ten Sonra
1. Test tamamlandı mı? ✓
2. Hatalar düzeltildi mi? ✓

### 8.2 Alpha/Beta Test (İsteğe Bağlı)
- **Alpha**: Kapalı test grubu
- **Beta**: Daha geniş test grubu
- **Open Beta**: Herkes test edebilir

### 8.3 Production Release
1. **"Production"** sekmesine git
2. **"Yeni sürüm oluştur"** tıkla
3. AAB dosyasını yükle
4. **"İncelemeye gönder"** tıkla

### 8.4 İnceleme Süresi
- Ortalama: **1-3 gün**
- İlk yayın: **1 hafta** kadar sürebilir
- Reddetme durumunda: Düzelt ve tekrar gönder

---

## 📊 Adım 9: Yayınlandıktan Sonra

### 9.1 Analytics Takibi
- Play Console Analytics
- Firebase Analytics (isteğe bağlı)

### 9.2 Abonelik Takibi
1. Play Console → **Gelir** → **Abonelikler**
2. Günlük/aylık rapor
3. İptal oranları

### 9.3 Kullanıcı Geri Bildirimleri
- Yorumları takip et
- 4+ yıldız hedefle
- Olumsuz yorumlara yanıt ver

---

## ⚠️ ÖNEMLİ NOTLAR

### Bundle ID
**app.json'da:**
```json
{
  "expo": {
    "android": {
      "package": "com.yourdomain.mobilediyetisyen"
    }
  }
}
```
⚠️ Bu ID'yi Play Console'da da kullan!

### Sürüm Numarası
- İlk yayın: `1.0.0`
- Güncellemeler: `1.0.1`, `1.1.0`, vb.
- Her güncellemede artır!

### Privacy Policy (Gizlilik Politikası)
**Gerekli!** Bir URL sağlamalısın:
- Website oluştur veya Google Docs kullan
- Veri toplama, kullanım ve silme bilgileri

---

## 🔄 Güncelleme Yayınlama

```bash
# 1. Kod güncellemelerini yap
# 2. app.json'da version ve versionCode artır
# 3. Yeni build oluştur
eas build --platform android --profile production

# 4. Play Console'a yükle
# Internal Test → Production
```

---

## 🆘 Sık Karşılaşılan Sorunlar

### 1. "Abonelik Hatası"
- Ürün ID'yi kontrol et: `premium_monthly_80tl`
- Play Console'da ürün aktif mi?

### 2. "Build Hatası"
- `eas build:configure` çalıştır
- credentials.json doğru mu?

### 3. "İnceleme Reddedildi"
- Red sebebini oku
- Düzelt ve tekrar gönder
- Genelde: metadata, screenshot, privacy policy sorunları

---

## 📞 Destek

**Play Console Yardım:**
- [https://support.google.com/googleplay/android-developer](https://support.google.com/googleplay/android-developer)

**Expo EAS Build:**
- [https://docs.expo.dev/build/introduction/](https://docs.expo.dev/build/introduction/)

**React Native IAP:**
- [https://docs.expo.dev/versions/latest/sdk/in-app-purchases/](https://docs.expo.dev/versions/latest/sdk/in-app-purchases/)

---

## ✅ Checklist

- [ ] Google Play Developer hesabı oluşturuldu (25$)
- [ ] Uygulama oluşturuldu
- [ ] Abonelik tanımlandı: `premium_monthly_80tl` (80 TRY/ay)
- [ ] AAB dosyası build edildi
- [ ] Store listing tamamlandı (başlık, açıklama, screenshots)
- [ ] İçerik derecelendirmesi yapıldı
- [ ] Veri güvenliği formu dolduruldu
- [ ] Privacy policy URL'i eklendi
- [ ] Internal test tamamlandı
- [ ] Production'a gönderildi
- [ ] İnceleme bekleniyor...
- [ ] YAYINDA! 🎉

---

**Başarılar! 🚀**
