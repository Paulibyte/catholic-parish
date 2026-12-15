# Parish Connect — Build Roadmap

One platform, many parishes. Holy Trinity Catholic Parish, Awaka (Owerri) is the first parish.
Stack: Next.js + self-hosted Postgres on your VPS. Parishioners use an Android app (Capacitor wrapper); admins use the web.

| Stage | What it delivers | Status |
|---|---|---|
| **1. Foundation & prayer library** | Multi-parish platform with logo, colours and details per parish. Join, sign-in and roles (Parishioner, Catechist, Priest, Parish Admin, Platform Owner). Full prayer library: Angelus, Regina Caeli (switches on automatically in Easter season), Rosary with all four mysteries and the 20-decade complete Rosary, Hail Holy Queen and the other Rosary prayers, Divine Mercy Chaplet, prayers before and after Communion, Spiritual Communion, Confession guide, Examination of Conscience, Act of Contrition, and 9 First Holy Communion catechism lessons. Listening mode with natural voices (Nigerian, Irish, British and American English), parish song before prayers, recorded human voices per prayer, bead counter, text size, favourites, Rosary options, reminder settings. Admin can edit or override any prayer and add parish prayers. | **Built** |
| **2. Android app & prayer alarms** | Android app (Capacitor) built on GitHub Actions and published from the owner's page to a /download page. Prayer alarms ring at members' set times even when the app is closed (church bell or a bundled hymn); tapping opens the prayer, plays the parish song, then reads the prayer. One-tap Angelus and Divine Mercy alarms. Prayers saved for offline use, and voice audio cached once heard. | **Built** |
| **3. Daily spiritual life** | Church calendar for Nigeria (seasons, feasts, colours, Year A/B/C and I/II; Epiphany and Corpus Christi on Sunday, Ascension on Thursday; Nigerian proper feasts), checked against an independent calendar for 2024-2036. Daily Mass readings for every day from the lectionary (Sunday, weekday, saints, multi-Mass days), shown in the World English Bible (British Edition) with listening. The priest can set the readings for any day. Daily reflections by the priest (text or his recorded voice). Built-in Bible (World English Bible British Edition and Douay-Rheims) with search. | **Built** |
| **4. News & announcements** | Announcements, news, bulletins and events, each with text, photos or flyers, and PDFs shown inside the app. Posts can be pinned, scheduled and set to expire. A notification bell with an unread count. Phone notifications for news and the daily reflection (6 am): browser notifications with no setup, and Android app notifications through Firebase once set up. Members choose which notifications they get. | **Built** |
| **5. Giving** | Tithe, AMC, donations and offerings through Paystack, Flutterwave or OPay, plus bank-transfer slip upload with admin confirmation. Receipts, giving history, and finance reports for the parish. | |
| **6. Bookings** | Mass intentions, thanksgiving Masses and prayer requests (with stipend). Church hall booking for weddings and events, with a calendar, clash checks and deposits. | |
| **7. Chat with priest / catechist** | The priest sets the topics (e.g. Marriage Counselling, Baptism, Confirmation, Spiritual Direction). Members start a conversation under a topic and it goes to the assigned priest or catechist. | |
| **8. Parish shop** | Bibles, rosaries, scapulars, missals and other sacramentals. Stock, orders, payment and pickup. | |
| **9. Projects & programmes** | Parish projects with target, progress bar, photos and donations; programme calendar. | |
| **10. Production hardening** | Password reset, rate limiting, audit log, daily backups, analytics dashboard. | |

## Licensing notes
- The traditional prayer texts used here are public domain. Meditations, guides and catechism lessons were written for this app.
- The **Good News Bible** and the **Lectionary/Missal readings** are copyrighted. Before publishing their full text, get permission from the Bible Society of Nigeria (GNB) and the CBCN liturgy office or the publisher of the lectionary edition used in Nigeria.
