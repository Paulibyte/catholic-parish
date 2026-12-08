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
