# ki Doğru Bir Yalan: lginç Bilgiler

Mobil uyumlu, çevrimdışı çalışabilen (PWA) ve **Capacitor + GitHub Actions** ile otomatik Android APK üreten bilgi oyunu.

## Özellikler
- 30 hazır ilginç bilgi (Bilim & Uzay, Tarih, Doğa & Hayvanlar, Coğrafya, Kültür & Yaşam)
- **Klasik Mod:** 3 can, seri (combo) çarpanı
- **Zamana Karşı:** Soru başına 15 saniye, hız bonusu
- **Birlikte Oyna:** 2 kişilik hazır yarış veya "Kendi Yalanını Yaz & Arkadaşına Ver" turu
- **Özel Soru & JSON çe Aktarma:** Yeni soruları uygulama içinden ekleme
- **Ses efektleri, titreşim, skor/XP takibi**

## Android APK Alma (GitHub Actions)
1. Bu klasörü GitHub'da yeni bir depoya gönderin (`.\yukle.ps1` veya GitHub Desktop).
2. GitHub'da **Actions** sekmesine girin.
3. **Android APK Build** çalışması tamamlanınca en alttaki **Artifacts** bölümünden `IkiDogruBirYalan-APK` dosyasını indirin ve içindeki `app-debug.apk` dosyasını Android telefona kurun.

## Kendi JSON Paketin Formatı

    [
      {
        "id": 100,
        "kategori": "Tarih",
        "zorluk": "kolay",
        "ifadeler": [
          "lk doğru ifade.",
          "kinci doğru ifade.",
          "Yalan olan ifade."
        ],
        "yalanIndex": 2,
        "aciklama": "Yalan olan ifadenin doğrusunu anlatan kısa not."
      }
    ]