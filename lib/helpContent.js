// The in-app user guide. Plain text with a little formatting:
//   **bold**   [link text](/path)   lines starting "- " are bullets, "1. " are numbered steps, blank line = new paragraph.
// Guides: 'member' for everyone; the rest are for parish staff roles.

export const GUIDES = {
  member: { title: 'Parishioners', icon: '\u{1F64F}', intro: 'How to use Parish Connect: praying, readings, giving, bookings and more.' },
  admin: { title: 'Parish Admin', icon: '\u2699', intro: 'Setting up the parish and managing members.' },
  priest: { title: 'Priest', icon: '\u271D', intro: 'Reflections, news, Mass intentions, hall requests, chat and projects.' },
  finance: { title: 'Finance / Treasurer', icon: '\u{1F4B3}', intro: 'Confirming payments, recording office payments, receipts and reports.' },
  shop: { title: 'Shop / Repository', icon: '\u{1F6CD}', intro: 'Items, stock and orders.' },
  catechist: { title: 'Catechist', icon: '\u{1F4D6}', intro: 'Answering parishioners in chat.' },
};

export const SECTIONS = [
  // ---------------- Parishioners ----------------
  { guide: 'member', title: 'Getting started', items: [
    { q: 'How do I join my parish?', a: `1. Open the app and tap **Find your parish**, or use the link your parish shared.
2. Tap **Join**, then enter your name, phone number (or email) and a password.
3. Some parishes approve new members first. You will see **Awaiting approval** until the parish office approves you.` },
    { q: 'How do I install the app on my phone?', a: `There are two ways:

- **Install from the browser** (any phone, including iPhone): on the home page or under **Me**, tap **Install app**. On iPhone, open the site in **Safari**, tap the Share button, then **Add to Home Screen**. See [Get the app](/download).
- **Android app**: download it from [Get the app](/download). It adds prayer **alarms** that ring with the parish hymn even when the phone is locked.` },
    { q: 'I forgot my password', a: `Ask the parish office. The Parish Admin will give you a **temporary password**. Sign in with it, and the app will ask you to choose your own new password.` },
    { q: 'The writing is too small', a: `Go to **Me** \u2192 **Text size** and choose Large or Extra large.` },
    { q: 'What do the buttons at the bottom do?', a: `- **Home**: today's feast, the priest's reflection, parish news and all services.
- **Prayers**: all prayers, with listening.
- **Rosary**: today's mysteries, or choose any set.
- **Me**: your settings, reminders, orders, bookings, giving and account.` },
  ] },
  { guide: 'member', title: 'Praying and listening', items: [
    { q: 'How do I listen to a prayer?', a: `Open any prayer and tap the round **play** button. The app reads it aloud and highlights each line; tap again to pause. Change the voice, speed and language right there on the prayer page.

Choose the voice and speed under **Me** \u2192 **Listening**. Natural voices sound like a real person; your parish chooses which ones are offered. The phone's own voice works without internet.` },
    { q: 'How do I pray the Rosary?', a: `Tap **Rosary** at the bottom. The app opens today's mysteries (Joyful, Sorrowful, Glorious or Luminous, following the Church's weekly order). Tap another set to pray it instead.

Under **Me** \u2192 **My Rosary** you can choose the opening versicles, the Memorare and the Prayer to St Michael at the end.` },
    { q: 'Can I pray in Latin?', a: `Yes. Under **Me** \u2192 **Prayer language**, choose **Latin**, or **Latin + English** to see both line by line. Common prayers (Our Father, Hail Mary, Glory Be, Angelus, Salve Regina and more) are available in Latin.` },
    { q: 'The parish hymn plays before prayers. Can I turn it off?', a: `Yes. Under **Me** \u2192 **Listening**, untick **Play hymns before and after prayers**. You can also tap **Skip** while it plays.` },
    { q: 'Can I pray without data?', a: `Yes. Under **Me** \u2192 **Pray without data**, tap **Save prayers for offline**. Prayers and the Rosary then open with no network. With the phone's own voice, listening also works offline.` },
    { q: 'How do I keep my favourite prayers at the top?', a: `Open a prayer and tap the star ☆ at the top. It is added to **My favourites**, which appear first.` },
  ] },
  { guide: 'member', title: 'Readings, reflections and the Bible', items: [
    { q: "Where are today's readings?", a: `On the home page, tap the coloured band with today's feast (or **Today's readings**). It shows the first reading, psalm, second reading (on Sundays and solemnities) and the Gospel, following the liturgical calendar used in Nigeria.` },
    { q: "Where is the priest's reflection?", a: `On the home page under **Today's reflection**, and all past reflections under **Reflections**. If the priest recorded his voice, you can listen to it.` },
    { q: 'How do I read or search the Bible?', a: `Open **Bible** from the home page. Choose a book and chapter, or use **Search**. You can switch between translations at the top of a chapter.` },
    { q: 'What is the liturgical calendar?', a: `**Calendar** shows each day's feast, its colour and rank, including Nigerian feasts such as Blessed Iwene Tansi (20 January) and Our Lady Queen of Nigeria (1 October).` },
  ] },
  { guide: 'member', title: 'Reminders and notifications', items: [
    { q: 'How do I set a reminder to pray?', a: `1. Go to **Me** \u2192 **Prayer reminders**.
2. Under **Quick add**, tap a suggestion (Angelus at 6 am, 12 noon and 6 pm, the Hour of Mercy at 3 pm, the Evening Rosary at 8 pm), or **+ Custom** to choose any prayer and time.
3. Make sure notifications are turned on for your phone (see below).

In the **Android app**, reminders ring as alarms with the parish hymn and open the prayer ready to pray. In the **installed web app** and browsers, they arrive as notifications.` },
    { q: 'How do I get parish news on my phone?', a: `Under **Me** \u2192 **Notifications on this device**, tap **Turn on notifications** and allow them when the phone asks. Choose which parish notifications you want (news, the daily reflection).

On **iPhone**, notifications only work after you install the app with **Add to Home Screen** (iOS 16.4 or newer) and open it from the home screen.` },
    { q: 'What is the bell at the top?', a: `The bell shows your notifications: parish news, replies from the priest, payment receipts, booking updates and reminders for pledges. A number means there are new ones.` },
  ] },
  { guide: 'member', title: 'News and bulletins', items: [
    { q: 'Where do I see announcements and the bulletin?', a: `On the home page under **Parish news**, or tap **News**. Bulletins may include a PDF you can read inside the app, and events may include flyers.` },
  ] },
  { guide: 'member', title: 'Tithe and giving', items: [
    { q: 'How do I pay my tithe or AMC?', a: `1. Tap **Tithe & Giving** on the home page.
2. Choose what you are paying for (Tithe, AMC, Thanksgiving offering, Building fund...). For monthly and yearly dues, choose the month or year.
3. Enter the amount and pay:
- **Card / Online**: you go to Paystack's secure page (card, bank transfer or USSD), then come back with your receipt.
- **Bank transfer**: transfer to the parish account shown, upload a photo of the slip, and tap **I have made the transfer**. Your receipt appears once the finance team confirms it.` },
    { q: 'Where are my receipts?', a: `Under **Tithe & Giving** \u2192 **My giving**. Tap any payment to open its official receipt, which you can print or save as PDF. Payments made at the parish office also appear here.` },
    { q: 'Have I paid my AMC this year?', a: `The top of **Tithe & Giving** shows whether this year's AMC and this month's tithe are paid, and what is left if you paid in part.` },
    { q: 'My transfer says "Awaiting confirmation"', a: `The finance team checks each transfer against the bank statement. This can take a few days. You will get a notification when it is confirmed. If it says **Not confirmed**, contact the parish office with your transfer slip.` },
  ] },
  { guide: 'member', title: 'Bookings', items: [
    { q: 'How do I book a Mass intention?', a: `1. Tap **Book a Mass** on the home page.
2. Choose the kind (Thanksgiving, Repose of the soul, Birthday...), the day and the Mass.
3. Write the intention as it should be read, e.g. "For the repose of the soul of Late Mr Peter Okeke".
4. Pay the stipend online or by transfer.

Bookings close some hours before each Mass, and a Mass may be full. See your bookings under **Me** \u2192 **My bookings**.` },
    { q: 'How do I send a prayer request?', a: `Tap **Prayer Request** on the home page, write your request and tap **Send**. Tick **Don't mention my name** if you prefer it read without your name.` },
    { q: 'How do I book the church hall?', a: `1. Tap **Book the Hall**. The calendar shows free dates in green; half-green days have the morning or evening free.
2. Tap a date, choose full day, morning or evening, the kind of event and your phone number, and send the request.
3. The parish reviews it and tells you the price and deposit. Then pay the deposit under **My bookings** to secure the date, and the balance later.` },
  ] },
  { guide: 'member', title: 'Chat with the priest', items: [
    { q: 'How do I ask the priest a question?', a: `Tap **Chat with Priest**, choose a topic (Spiritual direction, Marriage, Baptism, Sick call...) and write your message. You can send photos and voice notes once the conversation starts. You get a notification when someone replies.` },
    { q: 'Who can read my messages?', a: `Only you and the priests or catechists who answer that topic. Other parish staff cannot read them. **Confession cannot be made by chat.** For emergencies such as a sick call, also phone the parish.` },
  ] },
  { guide: 'member', title: 'Parish shop', items: [
    { q: 'How do I buy a Bible, rosary or other item?', a: `1. Tap **Parish Shop**, open an item, choose the option (e.g. colour) and quantity, and tap **Add to cart**.
2. Open the **Cart**, choose **Pick up** or **Delivery** (if offered), and pay now or choose **Pay at the office**.
3. You are notified when your order is ready. See all orders under **Me** \u2192 **My shop orders**.

Online orders not paid within a day are cancelled automatically, and the items go back on the shelf.` },
  ] },
  { guide: 'member', title: 'Projects and pledges', items: [
    { q: 'How do I support a parish project?', a: `Tap **Projects** (or the project on the home page). Read about it, see the photos and progress, then tap **Give now**. You can add a message, or give anonymously so your name is not shown on the honour roll.` },
    { q: 'What is a pledge?', a: `A promise to give an amount by a date, paid in parts. Tap **Make a pledge**, enter the amount and date. You are reminded a week before and on the day, and the pledge is marked fulfilled once you have given the full amount.` },
  ] },
  { guide: 'member', title: 'Your account and privacy', items: [
    { q: 'How do I change my password?', a: `**Me** \u2192 **Account & security** \u2192 **Change password**. Other phones you were signed in on are signed out.` },
    { q: 'I lost my phone', a: `Sign in on another phone or computer, go to **Me** \u2192 **Account & security** and tap **Sign out other devices**. Or ask the parish office to reset your password, which also signs out every device.` },
    { q: 'How do I delete my account?', a: `**Me** \u2192 **Account & security** \u2192 **Delete my account**, enter your password and type DELETE. Your name, phone, email, settings, chats and prayer requests are removed. Records of payments you made are kept by the parish as financial records.` },
    { q: 'Who can see my information?', a: `The parish office sees your name, phone or email and your payments to the parish. Chat messages are seen only by the priests or catechists who answer that topic. Transfer slips are seen only by the finance team. Your prayer reminders and settings are private to you.` },
  ] },
  { guide: 'member', title: 'Problems and fixes', items: [
    { q: 'I cannot hear the prayer', a: `- Check that the phone is not on silent and the media volume is up.
- Under **Me** \u2192 **Listening**, try another voice, or the phone's own voice.
- Natural voices need internet the first time a line is read.` },
    { q: 'Notifications are not arriving', a: `- Under **Me**, check that notifications are **on** for this device.
- In the phone's settings, allow notifications for the app (or for your browser).
- On iPhone, the app must be installed with **Add to Home Screen** and opened from the home screen.
- Some phones stop apps in the background to save battery: allow **Parish** (or the Android app) to run in the background.` },
    { q: 'It says "Too many attempts"', a: `For your safety, sign-in pauses for 15 minutes after several wrong passwords. Wait and try again, or ask the parish office to reset your password.` },
    { q: 'I was signed out', a: `This happens after a password change, after **Sign out other devices**, or after the parish office reset your password. Sign in again.` },
    { q: 'I paid with Paystack but it says not completed', a: `Open the payment again in a few minutes; the app checks with Paystack. If money left your account and it still shows not completed, contact the parish office with the Paystack email receipt.` },
  ] },

  // ---------------- Parish Admin ----------------
  { guide: 'admin', title: 'First-time setup checklist', items: [
    { q: 'What should I set up first?', a: `1. **Admin \u2192 Parish settings**: parish name, address, phone, logo, colours, home page picture, the voices members can choose for prayers and the Rosary (up to 7, with one as the default), and whether new members need approval. Upload the parish hymns (before, between and after prayers).
2. **Members**: give staff their roles (Priest, Catechist, Finance / Treasurer, Shop / Repository, Parish Admin).
3. **Giving \u2192 Setup**: add the parish bank account(s), check the funds (Tithe, AMC amount...), and enter the parish's own Paystack keys for online payments.
4. **Bookings \u2192 Setup**: Mass times, intention stipends, the hall with prices and deposit.
5. **Chat \u2192 Topics & who answers**: tick who answers each topic.
6. **Shop** and **Projects**: add items and any current appeal.
7. Share the parish joining link with parishioners. It is shown on **Parish settings** ("Members join at /p/...").` },
    { q: 'How do I choose the voices members hear?', a: `**Admin \u2192 Parish settings** \u2192 **Voices for prayers and the Rosary**. Tap **Change which voices are offered** and tick up to 7 voices; tap \u25b6 to hear each one say the Hail Mary. Use \u2191 and \u2193 to set the order members see, mark one as **Default**, then tap **Save details**. Members who had picked a voice you remove go back to the default.` },
  ] },
  { guide: 'admin', title: 'Members', items: [
    { q: 'How do I approve or block a member?', a: `**Admin \u2192 Members**. New members waiting for approval have an **Approve** button. To stop someone using the parish's pages, change their status to **Blocked** (and back to **Active** later if needed).` },
    { q: 'What can each role do?', a: `- **Parishioner**: everything in the member app.
- **Catechist**: answers the chat topics they are ticked for (Admin \u2192 Chat only).
- **Shop / Repository**: shop items, stock and orders.
- **Finance / Treasurer**: confirms transfers, records office payments, reports; also shop and projects money.
- **Priest**: reflections, readings, news, prayers, bookings, chat, projects.
- **Parish Admin**: everything for the parish, including settings, members, Paystack keys and the activity log.` },
    { q: 'A member forgot their password', a: `**Admin \u2192 Members** \u2192 **Reset password** next to their name. A temporary password (like grace-4821-hope) is shown **once**: give it to them in person or by phone. They must choose a new one when they sign in, and all their devices are signed out.` },
  ] },
  { guide: 'admin', title: 'Activity log and safety', items: [
    { q: 'How do I see who changed something?', a: `**Admin \u2192 Activity** lists payments confirmed, rejected or recorded, Paystack key changes, bank account changes, member changes, password resets and cancellations, with who did it and when. Entries cannot be edited or deleted.` },
    { q: 'Paystack keys', a: `Use the **parish's own** Paystack account so money settles straight into the parish bank account. Keys are saved encrypted and never shown again. In the Paystack dashboard, set the Webhook URL shown on **Giving \u2192 Setup**. Test with test keys first, then switch to live keys.` },
  ] },

  // ---------------- Priest ----------------
  { guide: 'priest', title: 'Reflections, readings and news', items: [
    { q: 'How do I post the daily reflection?', a: `**Admin \u2192 Reflections** \u2192 new reflection. Choose the day, write the reflection (and the scripture if you wish), and optionally record or upload your voice. Members are notified on the morning of that day.` },
    { q: 'How do I change the readings for a day?', a: `**Admin \u2192 Readings**: pick the day, then enter a different reference for any reading (e.g. Luke 1:26-38) and a note (e.g. for a parish feast). Leave the text empty and the app shows it from the Bible automatically.` },
    { q: 'How do I post news or the weekly bulletin?', a: `**Admin \u2192 News** \u2192 new post. Choose the type (Announcement, News, Bulletin, Event), write the message, add pictures or flyers, or attach the bulletin PDF. You can schedule it with **Publish at** and remove it automatically with **Remove after**. Members get a notification.` },
    { q: 'Can I add or edit prayers?', a: `**Admin \u2192 Prayers**: edit any prayer for your parish, add a Latin version, or add a new prayer (e.g. the parish's patron saint prayer).` },
  ] },
  { guide: 'priest', title: 'Mass intentions, prayer requests and the hall', items: [
    { q: 'How do I see the intentions for a Mass?', a: `**Admin \u2192 Bookings \u2192 Mass intentions**. Pick the day: intentions are grouped by Mass and kind. Tap **Print for the altar** for a clean list. Mark them **Offered** after Mass. Add intentions people booked at the office with **+ Add an office booking**.` },
    { q: 'Prayer requests', a: `**Admin \u2192 Bookings \u2192 Prayer requests**. Read or print the new requests and mark them **Prayed for**. Requests marked "don't mention my name" show as Name withheld.` },
    { q: 'How do I approve a hall booking?', a: `**Admin \u2192 Bookings \u2192 Hall**. For each request tap **Approve\u2026**, confirm the price and deposit, add a note if needed, or **Decline** with a reason. The member is notified and pays the deposit in the app, which confirms the date. Close dates for parish events under **Setup**.` },
  ] },
  { guide: 'priest', title: 'Chat and projects', items: [
    { q: 'How do I answer chat messages?', a: `**Admin \u2192 Chat** shows conversations for the topics you answer; new ones are marked. Open one and reply with text, a photo or a voice note. Under **Topics & who answers** you choose who answers each topic and the automatic first reply.` },
    { q: 'How do I start a project appeal?', a: `**Admin \u2192 Projects** \u2192 **+ New project**. Add the description, target, target date and photos, set the status to **Active**, and tick **Notify all parishioners**. Post **Progress** updates with photos as work goes on; everyone who gave or pledged is notified. Set it to **Completed** to thank all supporters.` },
  ] },

  // ---------------- Finance ----------------
  { guide: 'finance', title: 'Payments', items: [
    { q: 'How do I confirm a bank transfer?', a: `**Admin \u2192 Giving**: **Transfers to confirm** lists each reported transfer with the slip photo. Check it against the bank statement, then tap **Confirm received** (a numbered receipt is issued and the member notified) or **Not found** with a reason. Transfers for Mass stipends, hall fees, shop orders and projects appear here too.` },
    { q: 'How do I record cash, POS or cheque payments?', a: `**Admin \u2192 Giving \u2192 Record a payment**. Search for the member (or type the name if they are not on the app), choose the fund and month/year, the amount and how it was paid. A receipt is issued and appears in the member's app. For shop orders, hall bookings and projects, record office payments on that order, booking or project.` },
    { q: 'An online payment shows "Not completed"', a: `Open it under **Recent payments** and tap **Check with Paystack**. The app asks Paystack directly and records it if it was paid.` },
  ] },
  { guide: 'finance', title: 'Reports and setup', items: [
    { q: 'Where are the reports?', a: `**Admin \u2192 Giving \u2192 Reports**: totals by fund and month, totals by payment method, and AMC paid / not yet paid lists. Tap **Download** for an Excel (CSV) file of all payments with receipt numbers. Project donations and pledges have their own download on each project.` },
    { q: 'Bank accounts and funds', a: `**Admin \u2192 Giving \u2192 Setup**: add the parish accounts and edit funds (monthly, yearly or any time; fixed amounts such as AMC). Any fund can pay into its own account. Only the Parish Admin can change Paystack keys.` },
  ] },

  // ---------------- Shop ----------------
  { guide: 'shop', title: 'Items and orders', items: [
    { q: 'How do I add items?', a: `**Admin \u2192 Shop \u2192 Items & stock** \u2192 **+ Add item**: name, price, category, options (e.g. Small, Medium, Large), the number in stock (blank = not counted), description and up to 6 photos. Use the **+** and **\u2212** buttons to adjust stock after a delivery or count.` },
    { q: 'How do I handle an order?', a: `**Admin \u2192 Shop**:
1. **To prepare**: paid orders. Prepare the items (print a packing slip if useful), then tap **Mark ready for pickup** or **Mark sent for delivery**. The member is notified.
2. When collected or delivered, tap **Collected** / **Delivered**.
3. **Pay at office**: when the member comes, take payment and tap **Paid & collected**. A receipt is issued.
4. **Cancel order** puts the items back in stock.` },
    { q: 'Why did an order disappear from "Waiting for payment"?', a: `Online orders not paid in time (24 hours by default) are cancelled automatically and the items return to stock. You can change the time under **Settings** (Parish Admin or Finance).` },
  ] },

  // ---------------- Catechist ----------------
  { guide: 'catechist', title: 'Chat', items: [
    { q: 'How do I answer parishioners?', a: `**Admin \u2192 Chat** lists conversations for the topics you answer (e.g. Baptism, First Communion & Confirmation). New messages are marked; you also get a notification. Reply with text, photos or voice notes. Close a conversation when it is finished; the parishioner can reopen it by writing again.` },
    { q: 'I don\u2019t see any conversations', a: `Ask the parish priest or Parish Admin to tick you under **Chat \u2192 Topics & who answers**.` },
  ] },
];
