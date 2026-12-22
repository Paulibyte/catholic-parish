# Parish Connect (Stage 1)

A customisable Catholic parish app. One server hosts many parishes, and each has its own logo, colours, members and prayers.
See `ROADMAP.md` for the full plan.

## Run on your VPS (Ubuntu, Node 20+, Postgres 14+)

```bash
# 1. Database
sudo -u postgres psql -c "CREATE USER parish WITH PASSWORD 'strong-password';"
sudo -u postgres psql -c "CREATE DATABASE parishapp OWNER parish;"

# 2. App
cd /var/www && git clone <your repo> parish && cd parish
cp .env.example .env.local      # then edit: DATABASE_URL, SESSION_SECRET, SUPER_ADMIN_*, Azure key
npm install
npm run db:migrate              # creates tables (safe to re-run)
npm run db:seed                 # prayer library + your platform-owner login + Holy Trinity Awaka
npm run build
pm2 start npm --name parish -- start      # listens on port 3030
pm2 start scripts/worker.mjs --name parish-worker   # sends notifications (scheduled posts, 6 am reflection)
```

Point Nginx (e.g. `parish.jobtins.com`) at `http://127.0.0.1:3030`. Set `client_max_body_size 30M;` so song and recording uploads fit, then add SSL with certbot.

Back up the `storage/` folder along with the database. It holds logos, songs, recordings and cached voice audio.

## First use
1. Sign in at `/login` with `SUPER_ADMIN_EMAIL`. You land on **Platform**, where you can add parishes and click **Manage** on Holy Trinity.
2. Under **Admin → Parish settings**, set the logo, colours, default voice and the **prayer song**.
3. Share `/p/holy-trinity-awaka` with parishioners so they can join.
4. Under **Admin → Members**, make the parish priest(s) *Priest* and catechists *Catechist*.

## Natural voices
Listening uses Azure Speech neural voices, including Nigerian English (Ezinne, Abeo).
1. Create a Speech resource in the Azure portal; the free tier gives 500,000 characters a month.
2. Put its key and region in `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION`, then restart.

Each line of prayer is generated once per voice and speed and then cached in `storage/tts`. A Hail Mary heard by the whole parish is paid for only once.

Without a key, the app uses the phone's own voice. Admins can also upload a real recording for any prayer; it plays instead of the AI voice.

## Diocese, leaders and donations (platform owner)
Sign in with `SUPER_ADMIN_EMAIL`. Your owner pages have three tabs:
- **Parishes**: add, manage or suspend parishes.
- **Diocese & leaders**: the diocese name, cathedral, logo and "about" text, plus leaders (Archbishop, Bishop, Auxiliary Bishop, Vicar General and so on) with photos and profiles. The app serves one diocese at a time, so every parish shows this information.
- **Donations & Paystack**:
  - The appeal message and bank account for transfers.
  - Paystack public and secret keys. The secret key is stored encrypted using `SESSION_SECRET`, so if you change that secret, re-enter the keys.
  - The list of donations. Reported bank transfers wait for you to **Confirm** or **Reject** them after you check your bank.

For online giving, set the **Webhook URL** in your Paystack dashboard (Settings → API Keys & Webhooks) to `https://YOUR-DOMAIN/api/paystack/webhook`. Payments are always confirmed directly with Paystack before they count as received.

Each parish admin can replace the home page picture under **Admin → Parish settings**. The default is the Holy Family picture in `public/images/holy-family.png`.

## Android app, prayer alarms and offline prayer (Stage 2)
- The Android app is built by GitHub Actions and published from the owner's **Android app** tab. Members download it from `/download`. Full steps are in **`mobile/README-ANDROID.md`**.
- Prayer alarms ring at members' times even when the app is closed. Tapping one opens the prayer, plays the parish song, then reads the prayer aloud.
- **Me → Save prayers for offline** keeps every prayer and the Rosary on the phone. Signing out clears them.

## Install as an app (PWA) and the user guide
- Members can **install Parish Connect from the browser** (iPhone, Android, computers): an **Install app** banner on the home page (can be dismissed for 30 days), a card under **Me**, and on `/download` and the public landing page. Android/Chrome show a one-tap install button; iPhone shows the Safari steps (Share → Add to Home Screen); it is hidden inside the Android app and once installed.
- Home-screen shortcuts: Rosary, Today's readings, Prayers, Giving.
- **Prayer reminders now also arrive as notifications** on the installed web app and browsers with notifications turned on (including iPhone, iOS 16.4+ when installed). The Android app keeps ringing its own alarms.
- **Help & user guide**: searchable and printable. Members: Home → **Help**, or Me → **Help & user guide** (`/app/help`). Staff: **Admin → ? Help** (`/admin/help`), with a guide for each role. Public copy for sharing: `/help` (e.g. `/help?for=finance`). The text lives in `lib/helpContent.js`.

## Running in production (Stage 10)
See **RUNBOOK.md** for backups, restoring, updates, health checks and common requests (forgotten passwords, lost phones). In short:
- Backups run nightly from `catholic-worker` into `/var/backups/catholic`; copy them off the server (RUNBOOK, "Off-site copy").
- **Platform owner → System** shows the worker, backups, disk space and errors from phones; `/api/health` is for uptime monitors.
- **Parish Admin → Activity** shows who confirmed payments, changed keys, reset passwords and so on.
- Members can change their password, sign out other devices, or delete their account under **Me**. The Parish Admin resets forgotten passwords under **Members**.

## Projects & donations (Stage 9)
- **Admin → Projects → + New project** (Priest or Parish Admin). Add the description, target, target date and photos, then set the status to **Active**. Tick *Notify all parishioners* to announce it once.
- The active project appears on the home page with a progress bar. Members give online, by transfer or at the office, can add a message or give anonymously, and can **pledge** an amount with a due date. They are reminded a week before and on the due date, and the pledge is marked fulfilled automatically when they have given the full amount.
- **Progress**: post updates from the site with photos and the % of work done. Tick *Notify* to tell everyone who gave or pledged.
- **Donations / Pledges** (Parish Admin and Finance): record money received at the office or at a launching, add paper pledges, and download everything as an Excel CSV.
- Setting the project to **Completed** thanks every supporter by notification.

## Parish shop (Stage 8)
- **Admin → Shop → Items & stock**: add items with up to 6 photos, price, options (e.g. `Small, Medium, Large` or `Brown, Blue`), category and the number in stock (leave blank to not count). The quick + / – buttons adjust stock after a delivery or a count.
- **Settings** (Parish Admin and Finance): open/close the shop, allow "pay at the office", delivery and its fee, the bank account for shop payments, how long unpaid online orders are held (24 hours by default), and categories.
- **Orders**: *To prepare* (paid), *Ready / out*, *Pay at office*, *Waiting for payment*, *Completed*, *Cancelled*. Mark an order ready (the member is notified), collected or delivered, record payment made at the office, cancel (items go back into stock), or print a packing slip.
- Give the person who runs the repository the **Shop / Repository** role. They only see the Shop section.
- Stock is held from the moment an order is placed, so two people can never buy the last item. Orders not paid in time are cancelled automatically by the worker and their items return to stock, so keep `catholic-worker` running.
- Transfers for orders are confirmed under Giving like any other transfer; every payment gets a numbered receipt and shows in the Giving reports.

## Chat with the priest (Stage 7)
- Members tap **Chat with Priest** on the home page, choose a topic and write. They can send photos, documents and voice notes. Confession cannot be made by chat; the page says so.
- **Admin → Chat → Topics & who answers** (priests and the Parish Admin): add or edit topics, set an automatic first reply, and tick who answers each topic. **Only the people ticked can read that topic's conversations**, so spiritual direction stays between the member and the priest.
- To let a catechist answer (e.g. Baptism, First Communion), give them the **Catechist** role under Members, then tick them on the topic. Catechists only see the Chat section.
- Replies arrive as phone notifications. A burst of messages makes one notification, not one per message.
- Voice notes in the Android app need the microphone permission: rebuild the app once (GitHub Actions) after this update.

## Bookings (Stage 6)
Priests and the Parish Admin manage bookings under **Admin → Bookings**.
- **Setup**: Mass times (with an optional limit of intentions per Mass), kinds of intention and their stipends, halls (photo, prices, deposit, rules), closed dates, cut-off hours, and which bank account stipends and hall fees go into. Typical Mass times and intention kinds are created for you; edit them to match the parish.
- **Mass intentions**: members choose the kind, day and Mass, write the intention and pay the stipend (Paystack or transfer). The **Mass intentions** tab lists each day's intentions by Mass, with **Print for the altar**. Intentions brought to the office can be added there with a receipt.
- **Prayer requests**: members send requests; mark them prayed for, or print the list.
- **Hall**: members pick a free date on the calendar and send a request. Approve it with the price and deposit (or decline). The member then pays the deposit in the app, which confirms the date, and pays the balance later. Payments made at the office can be recorded on the booking.
- Stipend and hall payments go through the same Giving system: transfers appear in **Admin → Giving** for the finance team to confirm, and every payment gets a numbered receipt.

## Tithe & Giving (Stage 5)
Money goes straight to **each parish's own** bank accounts and Paystack account, never through the platform.
- **Admin → Giving → Setup**: add the parish bank account(s) and edit the funds. Tithe (monthly), AMC (yearly; set the amount, e.g. N5,000), Thanksgiving offering and Building fund are created automatically. Any fund can pay into a different account.
- **Online giving**: the Parish Admin pastes the parish's own Paystack keys (stored encrypted, never shown again). In Paystack set the Webhook URL shown on that page: `https://YOUR-DOMAIN/api/paystack/parish/<parish id>`.
- **Finance / Treasurer role**: give a member this role under **Admin → Members**. They see only the Giving pages: confirm or reject reported transfers (with the slip photo), record cash, POS or cheque payments made at the office (also for people without the app), and see reports.
- **Members**: home → **Tithe & Giving**. Pay by card through Paystack, or transfer and upload the slip. They see whether this month's tithe and this year's AMC are paid, their history, and printable receipts. They get a notification when a payment is confirmed or not found.
- **Reports**: totals by fund and month, AMC paid / not yet paid lists, and an Excel (CSV) download.
- Receipts are numbered per parish (`HTA-2026-00001`); set the prefix on the Setup page.
- Transfer slips are private: only the finance team and the member who sent it can open them.

## News and notifications (Stage 4)
- **Admin → News**: post announcements, news, bulletins and events, each with text, photos or flyers, and a PDF. Posts can be pinned, scheduled and set to expire.
- Members see posts on the home page and under **News**, with a bell at the top for new items.
- **Phone notifications** for news and the day's reflection (sent at 6 am) need the **worker** process running: `pm2 start scripts/worker.mjs --name parish-worker`.
- **Browser notifications** work without setup. **Android app notifications** need Firebase: see **Platform → Notifications**, then add the `GOOGLE_SERVICES_JSON` secret in GitHub and rebuild the app.

## Daily readings, calendar, Bible and reflections (Stage 3)
- **Today** shows the day's celebration and liturgical colour, the priest's reflection, and the Mass readings with listening. Members open it from the home page.
- **Calendar** shows the whole Church year for Nigeria, month by month.
- **Bible**: the World English Bible, British Edition (with the Catholic books) and the Douay-Rheims, with search.
- **Admin → Reflections**: priests write the daily reflection and can upload a recording of their own voice.
- **Admin → Readings**: priests or admins can set different readings for any date, or paste their licensed lectionary text.
- Data sources and licences are in `data/liturgy/NOTICE.md`.

## Hymns
There are three hymn slots: **before prayers**, **between decades** (Rosary and Divine Mercy Chaplet) and **after prayers**.
- Set diocese-wide defaults under **Platform → Hymns**.
- Each parish can replace any slot under **Admin → Parish settings → Hymns**.
- Members can turn hymns off, or just the between-decades hymn, under **Me**, and can skip a hymn while it plays.
- To change the phone alarm sound, put the audio file in `mobile/alarm-song/` and rebuild the Android app.

## Latin prayers
The common prayers come with their traditional Latin text: the Sign of the Cross, Pater Noster, Ave Maria, Gloria Patri, the Creed, the Angelus, Regina Caeli, Salve Regina, the Memorare, Sub Tuum Praesidium, the Rosary prayers, the Divine Mercy Chaplet, Anima Christi, the Act of Contrition, Tantum Ergo, graces and others.

On any prayer that has Latin, members can switch between **English**, **Latin** or **Latin + English** (the English sits under each Latin line), and set a default in **Me**. The guided Rosary can be prayed fully in Latin.

There is no AI voice for Latin, so Latin is read by Italian neural voices (Diego, Elsa, Giuseppe), which give the traditional Church Latin pronunciation. Admins can add or edit a Latin version of any prayer under **Admin → Prayers → Edit → Latin text**.

## Customising prayers
**Admin → Prayers** lets the priest or admin:
- edit any prayer, which saves a parish version and leaves other parishes unchanged;
- hide a prayer;
- attach a recording;
- add new parish prayers, for example the parish prayer, a novena or an Igbo-language prayer.

**Restore** brings back the shared version.

## Project layout
- `db/schema.sql`: tables
- `lib/content/prayers.js`: shared prayer library and Rosary mysteries
- `lib/rosary.js`: builds the guided Rosary
- `components/Reader.js`: prayer reader and listening player
- `app/app/*`: parishioner screens
- `app/admin/*`: parish admin
- `app/super`: platform owner
