// Shared prayer library seeded for every parish.
// Traditional prayer texts are public domain; guides, meditations and catechism
// lessons are original text written for this app. Parishes can override any item.
//
// Block types:
//   {t:'heading', v}            section heading
//   {t:'text', v, repeat?}      prayer text (read aloud)
//   {t:'rubric', v}             instruction in italics (not read aloud)
//   {t:'vr', v, r}              versicle (V.) and response (R.)
//   {t:'q', v, a}               catechism question and answer
//   {t:'ref', key, repeat?}     include another prayer from the library

const T = (v, repeat) => (repeat ? { t: 'text', v, repeat } : { t: 'text', v });
const H = (v) => ({ t: 'heading', v });
const R = (v) => ({ t: 'rubric', v });
const VR = (v, r) => ({ t: 'vr', v, r });
const Q = (v, a) => ({ t: 'q', v, a });
const REF = (key, repeat) => (repeat ? { t: 'ref', key, repeat } : { t: 'ref', key });

export const CATEGORIES = [
  { key: 'daily', label: 'Daily Prayers' },
  { key: 'marian', label: 'Marian Prayers' },
  { key: 'rosary', label: 'The Holy Rosary' },
  { key: 'mercy', label: 'Divine Mercy' },
  { key: 'eucharist', label: 'Holy Communion' },
  { key: 'confession', label: 'Confession' },
  { key: 'catechism', label: 'First Holy Communion Catechism' },
];

export const PRAYERS = [
  // ---------------- Daily / basic ----------------
  { key: 'sign-of-the-cross', title: 'Sign of the Cross', category: 'daily', sort: 1,
    body: [T('In the name of the Father, and of the Son, and of the Holy Spirit. Amen.')] },
  { key: 'our-father', title: 'Our Father', category: 'daily', sort: 2,
    body: [T('Our Father, who art in heaven, hallowed be thy name; thy kingdom come; thy will be done on earth as it is in heaven. Give us this day our daily bread; and forgive us our trespasses, as we forgive those who trespass against us; and lead us not into temptation, but deliver us from evil. Amen.')] },
  { key: 'hail-mary', title: 'Hail Mary', category: 'daily', sort: 3,
    body: [T('Hail Mary, full of grace, the Lord is with thee; blessed art thou among women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.')] },
  { key: 'glory-be', title: 'Glory Be', category: 'daily', sort: 4,
    body: [T('Glory be to the Father, and to the Son, and to the Holy Spirit. As it was in the beginning, is now, and ever shall be, world without end. Amen.')] },
  { key: 'apostles-creed', title: "Apostles' Creed", category: 'daily', sort: 5,
    body: [T('I believe in God, the Father almighty, Creator of heaven and earth; and in Jesus Christ, his only Son, our Lord; who was conceived by the Holy Spirit, born of the Virgin Mary, suffered under Pontius Pilate, was crucified, died, and was buried. He descended into hell; the third day he rose again from the dead; he ascended into heaven, and sitteth at the right hand of God, the Father almighty; from thence he shall come to judge the living and the dead. I believe in the Holy Spirit, the holy Catholic Church, the communion of saints, the forgiveness of sins, the resurrection of the body, and life everlasting. Amen.')] },
  { key: 'come-holy-spirit', title: 'Come, Holy Spirit', category: 'daily', sort: 6,
    body: [
      T('Come, Holy Spirit, fill the hearts of thy faithful, and kindle in them the fire of thy love.'),
      VR('Send forth thy Spirit, and they shall be created.', 'And thou shalt renew the face of the earth.'),
      T('Let us pray. O God, who by the light of the Holy Spirit didst instruct the hearts of the faithful, grant that by the same Holy Spirit we may be truly wise and ever rejoice in his consolation. Through Christ our Lord. Amen.'),
    ] },
  { key: 'morning-offering', title: 'Morning Offering', category: 'daily', sort: 7,
    body: [T('O Jesus, through the Immaculate Heart of Mary, I offer thee my prayers, works, joys and sufferings of this day, for all the intentions of thy Sacred Heart, in union with the Holy Sacrifice of the Mass throughout the world, in reparation for my sins, for the intentions of all our associates, and in particular for the intentions of the Holy Father. Amen.')] },
  { key: 'guardian-angel', title: 'Prayer to the Guardian Angel', category: 'daily', sort: 8,
    body: [T('Angel of God, my guardian dear, to whom God’s love commits me here, ever this day be at my side, to light and guard, to rule and guide. Amen.')] },
  { key: 'st-michael', title: 'Prayer to St Michael the Archangel', category: 'daily', sort: 9,
    body: [T('Saint Michael the Archangel, defend us in battle; be our protection against the wickedness and snares of the devil. May God rebuke him, we humbly pray; and do thou, O Prince of the heavenly host, by the power of God, cast into hell Satan and all the evil spirits who prowl about the world seeking the ruin of souls. Amen.')] },
  { key: 'grace-before-meals', title: 'Grace Before Meals', category: 'daily', sort: 10,
    body: [T('Bless us, O Lord, and these thy gifts, which we are about to receive from thy bounty, through Christ our Lord. Amen.')] },
  { key: 'grace-after-meals', title: 'Grace After Meals', category: 'daily', sort: 11,
    body: [T('We give thee thanks, almighty God, for all thy benefits, who livest and reignest for ever and ever. Amen.'), T('May the souls of the faithful departed, through the mercy of God, rest in peace. Amen.')] },
  { key: 'eternal-rest', title: 'Eternal Rest (for the Faithful Departed)', category: 'daily', sort: 12,
    body: [VR('Eternal rest grant unto them, O Lord.', 'And let perpetual light shine upon them.'), VR('May they rest in peace.', 'Amen.'), T('May their souls and the souls of all the faithful departed, through the mercy of God, rest in peace. Amen.')] },
  { key: 'act-of-faith', title: 'Act of Faith', category: 'daily', sort: 13,
    body: [T('O my God, I firmly believe that thou art one God in three divine Persons, Father, Son and Holy Spirit. I believe that thy divine Son became man and died for our sins, and that he will come to judge the living and the dead. I believe these and all the truths which the holy Catholic Church teaches, because thou hast revealed them, who canst neither deceive nor be deceived. Amen.')] },
  { key: 'act-of-hope', title: 'Act of Hope', category: 'daily', sort: 14,
    body: [T('O my God, relying on thy almighty power and infinite mercy and promises, I hope to obtain pardon of my sins, the help of thy grace, and life everlasting, through the merits of Jesus Christ, my Lord and Redeemer. Amen.')] },
  { key: 'act-of-love', title: 'Act of Love', category: 'daily', sort: 15,
    body: [T('O my God, I love thee above all things, with my whole heart and soul, because thou art all-good and worthy of all love. I love my neighbour as myself for the love of thee. I forgive all who have injured me, and ask pardon of all whom I have injured. Amen.')] },

  // ---------------- Marian ----------------
  { key: 'angelus', title: 'The Angelus', category: 'marian', sort: 1,
    summary: 'Prayed at 6 am, 12 noon and 6 pm (outside the Easter season).',
    body: [
      VR('The Angel of the Lord declared unto Mary.', 'And she conceived of the Holy Spirit.'),
      REF('hail-mary'),
      VR('Behold the handmaid of the Lord.', 'Be it done unto me according to thy word.'),
      REF('hail-mary'),
      VR('And the Word was made flesh.', 'And dwelt among us.'),
      REF('hail-mary'),
      VR('Pray for us, O holy Mother of God.', 'That we may be made worthy of the promises of Christ.'),
      T('Let us pray. Pour forth, we beseech thee, O Lord, thy grace into our hearts; that we, to whom the Incarnation of Christ thy Son was made known by the message of an Angel, may by his Passion and Cross be brought to the glory of his Resurrection. Through the same Christ our Lord. Amen.'),
      R('Many parishes add the Glory Be three times.'),
      REF('glory-be', 3),
    ] },
  { key: 'regina-caeli', title: 'Regina Caeli (Queen of Heaven)', category: 'marian', sort: 2,
    summary: 'Replaces the Angelus from Easter Sunday to Pentecost Sunday.',
    body: [
      VR('Queen of Heaven, rejoice, alleluia.', 'For he whom thou didst merit to bear, alleluia,'),
      VR('Has risen, as he said, alleluia.', 'Pray for us to God, alleluia.'),
      VR('Rejoice and be glad, O Virgin Mary, alleluia.', 'For the Lord has truly risen, alleluia.'),
      T('Let us pray. O God, who through the resurrection of thy Son, our Lord Jesus Christ, didst vouchsafe to give joy to the world, grant, we beseech thee, that through the intercession of the Virgin Mary, his Mother, we may obtain the joys of everlasting life. Through the same Christ our Lord. Amen.'),
    ] },
  { key: 'hail-holy-queen', title: 'Hail, Holy Queen', category: 'marian', sort: 3,
    body: [
      T('Hail, holy Queen, Mother of mercy, our life, our sweetness and our hope. To thee do we cry, poor banished children of Eve. To thee do we send up our sighs, mourning and weeping in this valley of tears. Turn then, most gracious advocate, thine eyes of mercy toward us; and after this our exile, show unto us the blessed fruit of thy womb, Jesus. O clement, O loving, O sweet Virgin Mary.'),
      VR('Pray for us, O holy Mother of God.', 'That we may be made worthy of the promises of Christ.'),
    ] },
  { key: 'memorare', title: 'The Memorare', category: 'marian', sort: 4,
    body: [T('Remember, O most gracious Virgin Mary, that never was it known that anyone who fled to thy protection, implored thy help, or sought thy intercession was left unaided. Inspired by this confidence, I fly unto thee, O Virgin of virgins, my Mother. To thee do I come, before thee I stand, sinful and sorrowful. O Mother of the Word Incarnate, despise not my petitions, but in thy mercy hear and answer me. Amen.')] },

  { key: 'sub-tuum', title: 'We Fly to Thy Patronage (Sub Tuum Praesidium)', category: 'marian', sort: 5,
    summary: 'The oldest known prayer to the Blessed Virgin Mary.',
    body: [T('We fly to thy patronage, O holy Mother of God; despise not our petitions in our necessities, but deliver us always from all dangers, O glorious and blessed Virgin. Amen.')] },

  // ---------------- Rosary parts (used by the guided Rosary) ----------------
  { key: 'rosary-opening', title: 'Rosary Opening Versicles', category: 'rosary', sort: 50,
    body: [
      VR('Thou, O Lord, wilt open my lips.', 'And my tongue shall announce thy praise.'),
      VR('Incline unto my aid, O God.', 'O Lord, make haste to help me.'),
      REF('glory-be'),
    ] },
  { key: 'fatima-prayer', title: 'Fatima Prayer (O my Jesus)', category: 'rosary', sort: 51,
    body: [T('O my Jesus, forgive us our sins, save us from the fires of hell; lead all souls to heaven, especially those in most need of thy mercy.')] },
  { key: 'rosary-closing-prayer', title: 'Rosary Closing Prayer', category: 'rosary', sort: 52,
    body: [T('Let us pray. O God, whose only-begotten Son, by his life, death and resurrection, has purchased for us the rewards of eternal life; grant, we beseech thee, that meditating upon these mysteries of the most holy Rosary of the Blessed Virgin Mary, we may imitate what they contain and obtain what they promise. Through the same Christ our Lord. Amen.')] },
  { key: 'how-to-pray-rosary', title: 'How to Pray the Rosary', category: 'rosary', sort: 1,
    summary: 'A step-by-step guide. Use "Pray the Rosary" for the guided version with listening.',
    body: [
      H('Beginning'),
      T('Holding the crucifix, make the Sign of the Cross and pray the Apostles’ Creed. On the first large bead pray the Our Father. On the next three beads pray three Hail Marys, for an increase of faith, hope and charity. Then pray the Glory Be.'),
      H('Each decade'),
      T('Announce the mystery and think about it for a moment. On the large bead pray the Our Father. On the ten small beads pray ten Hail Marys while meditating on the mystery. Finish with the Glory Be and the Fatima Prayer.'),
      H('Ending'),
      T('After five decades pray the Hail, Holy Queen and the closing prayer, then make the Sign of the Cross. Praying all four sets of mysteries makes the complete Rosary of twenty decades.'),
      H('Which mysteries today?'),
      T('Joyful Mysteries on Monday and Saturday. Sorrowful Mysteries on Tuesday and Friday. Glorious Mysteries on Wednesday and Sunday. Luminous Mysteries on Thursday.'),
    ] },

  // ---------------- Divine Mercy ----------------
  { key: 'divine-mercy-chaplet', title: 'Chaplet of the Divine Mercy', category: 'mercy', sort: 1,
    summary: 'Prayed on ordinary rosary beads, especially at 3 pm, the Hour of Mercy.',
    body: [
      R('Begin with the Sign of the Cross.'),
      REF('sign-of-the-cross'),
      REF('our-father'),
      REF('hail-mary'),
      REF('apostles-creed'),
      ...[1, 2, 3, 4, 5].flatMap((n) => [
        H(`Decade ${n}`),
        R('On the large bead:'),
        T('Eternal Father, I offer thee the Body and Blood, Soul and Divinity of thy dearly beloved Son, our Lord Jesus Christ, in atonement for our sins and those of the whole world.'),
        R('On each of the ten small beads:'),
        T('For the sake of his sorrowful Passion, have mercy on us and on the whole world.', 10),
        ...(n < 5 ? [{ t: 'interlude' }] : []),
      ]),
      H('Conclusion'),
      R('Pray three times:'),
      T('Holy God, Holy Mighty One, Holy Immortal One, have mercy on us and on the whole world.', 3),
      R('Optional:'),
      T('O Blood and Water, which gushed forth from the Heart of Jesus as a fount of mercy for us, I trust in thee.', 3),
      T('Jesus, I trust in thee.'),
      REF('sign-of-the-cross'),
    ] },

  // ---------------- Eucharist ----------------
  { key: 'before-communion', title: 'Prayers Before Holy Communion', category: 'eucharist', sort: 1,
    body: [
      R('Prepare your heart quietly. You should be in a state of grace and keep the one-hour fast before receiving.'),
      REF('act-of-faith'), REF('act-of-hope'), REF('act-of-love'),
      H('Prayer of Desire'),
      T('Lord Jesus, I believe that you are truly present in the Holy Eucharist, your Body and Blood, Soul and Divinity. I am not worthy of so great a gift, yet you invite me to your table. Cleanse my heart of every sin, increase my faith, and fill me with love, so that I may receive you with reverence and joy. Come, Lord Jesus, and make your home in me. Amen.'),
      H('Before receiving'),
      T('Lord, I am not worthy that thou shouldst enter under my roof, but only say the word and my soul shall be healed.'),
    ] },
  { key: 'after-communion', title: 'Prayers After Holy Communion', category: 'eucharist', sort: 2,
    body: [
      H('Anima Christi'),
      T('Soul of Christ, sanctify me. Body of Christ, save me. Blood of Christ, inebriate me. Water from the side of Christ, wash me. Passion of Christ, strengthen me. O good Jesus, hear me. Within thy wounds hide me. Suffer me not to be separated from thee. From the malicious enemy defend me. In the hour of my death call me, and bid me come unto thee, that with thy saints I may praise thee for ever and ever. Amen.'),
      H('Thanksgiving'),
      T('Thank you, Lord Jesus, for coming to me in Holy Communion. I adore you, I praise you and I love you. Stay with me today; guide my thoughts, my words and my actions. Help me to carry your peace to my family, my work and everyone I meet. Bless our parish, our priests and all who are in need. Amen.'),
    ] },
  { key: 'spiritual-communion', title: 'Act of Spiritual Communion', category: 'eucharist', sort: 3,
    summary: 'For when you cannot receive Holy Communion.',
    body: [T('My Jesus, I believe that thou art present in the Most Holy Sacrament. I love thee above all things, and I desire to receive thee into my soul. Since I cannot at this moment receive thee sacramentally, come at least spiritually into my heart. I embrace thee as if thou wert already there, and unite myself wholly to thee. Never permit me to be separated from thee. Amen.')] },

  { key: 'tantum-ergo', title: 'Tantum Ergo (Benediction)', category: 'eucharist', sort: 4,
    summary: 'Sung at Benediction of the Blessed Sacrament.',
    body: [
      T('Down in adoration falling, lo! the sacred Host we hail; lo! o\u2019er ancient forms departing, newer rites of grace prevail; faith for all defects supplying, where the feeble senses fail.'),
      T('To the everlasting Father, and the Son who reigns on high, with the Holy Spirit proceeding forth from each eternally, be salvation, honour, blessing, might and endless majesty. Amen.'),
      VR('Thou didst give them bread from heaven.', 'Containing in itself all sweetness.'),
      T('Let us pray. O God, who under a wonderful sacrament hast left us a memorial of thy Passion, grant us, we beseech thee, so to venerate the sacred mysteries of thy Body and Blood, that we may ever feel within us the fruit of thy redemption. Who livest and reignest for ever and ever. Amen.'),
    ] },

  // ---------------- Confession ----------------
  { key: 'act-of-contrition', title: 'Act of Contrition', category: 'confession', sort: 1,
    body: [
      T('O my God, I am heartily sorry for having offended thee, and I detest all my sins because I dread the loss of heaven and the pains of hell; but most of all because they offend thee, my God, who art all-good and deserving of all my love. I firmly resolve, with the help of thy grace, to confess my sins, to do penance, and to amend my life. Amen.'),
      H('Short form'),
      T('O my God, because thou art so good, I am very sorry that I have sinned against thee, and by the help of thy grace I will not sin again. Amen.'),
    ] },
  { key: 'confession-guide', title: 'How to Prepare for Confession', category: 'confession', sort: 2,
    body: [
      H('1. Pray'),
      T('Ask the Holy Spirit to help you remember your sins honestly and to be truly sorry for them.'),
      REF('come-holy-spirit'),
      H('2. Examine your conscience'),
      T('Go through the Examination of Conscience slowly. Note any serious sins and roughly how often they happened since your last good confession.'),
      H('3. Be sorry and resolve to change'),
      T('Sorrow for sin and a firm decision to avoid it, and the situations that lead to it, are what make a confession good.'),
      H('4. In the confessional'),
      T('Make the Sign of the Cross and say: Bless me, Father, for I have sinned. It has been (how long) since my last confession. These are my sins.'),
      T('Tell your sins simply and honestly. When you have finished, say: For these and all the sins of my past life, I am sorry.'),
      H('5. Listen and receive your penance'),
      T('The priest may give you some advice and will give you a penance. When he asks, pray the Act of Contrition.'),
      H('6. Absolution'),
      T('The priest will pray the words of absolution. Make the Sign of the Cross and answer Amen. When he dismisses you, you may say: Thanks be to God.'),
      H('7. Afterwards'),
      T('Do your penance as soon as you can, and thank God for his mercy.'),
    ] },
  { key: 'examination-of-conscience', title: 'Examination of Conscience', category: 'confession', sort: 3,
    summary: 'Based on the Ten Commandments.',
    body: [
      H('1. I am the Lord your God; you shall not have strange gods before me'),
      T('Have I neglected daily prayer? Have I consulted native doctors, fortune tellers or charms, or trusted in anything above God? Have I denied my faith or been ashamed of it?'),
      H('2. You shall not take the name of the Lord your God in vain'),
      T('Have I used God’s name carelessly or in anger? Have I sworn falsely or broken a promise made to God?'),
      H('3. Remember to keep holy the Lord’s Day'),
      T('Have I missed Mass on Sunday or a holy day of obligation through my own fault? Have I come late or been distracted on purpose? Have I done unnecessary work on Sunday?'),
      H('4. Honour your father and your mother'),
      T('Have I disobeyed or disrespected my parents, guardians or lawful superiors? Have I neglected my duties to my family, the elderly or the sick?'),
      H('5. You shall not kill'),
      T('Have I hurt anyone in body or spirit? Have I held hatred, refused to forgive, or wished harm on others? Have I harmed my own health through drunkenness or drugs?'),
      H('6 and 9. You shall not commit adultery; you shall not covet your neighbour’s wife'),
      T('Have I been unfaithful or impure in thought, word or action? Have I watched or shared impure material? Have I failed to respect my own body or the dignity of others?'),
      H('7 and 10. You shall not steal; you shall not covet your neighbour’s goods'),
      T('Have I stolen, cheated, taken bribes, or damaged others’ property? Have I failed to pay debts or a fair wage? Have I been envious of others’ success?'),
      H('8. You shall not bear false witness against your neighbour'),
      T('Have I lied, gossiped, spread rumours, or damaged someone’s good name? Have I failed to keep a secret entrusted to me?'),
      H('Precepts of the Church'),
      T('Have I received Holy Communion at least once a year during Easter time? Have I kept the days of fasting and abstinence? Have I supported the Church according to my means?'),
    ] },

  // ---------------- First Holy Communion catechism ----------------
  { key: 'catechism-1-god', title: 'Lesson 1: God Our Creator', category: 'catechism', sort: 1,
    body: [
      Q('Who made you?', 'God made me.'),
      Q('Why did God make you?', 'God made me to know him, to love him and to serve him in this world, and to be happy with him for ever in heaven.'),
      Q('Who is God?', 'God is the Supreme Being, who made all things and keeps them in existence. He is all-good, all-knowing and all-powerful.'),
      Q('Where is God?', 'God is everywhere.'),
      Q('Does God see us?', 'Yes. God sees us and watches over us with love.'),
    ] },
  { key: 'catechism-2-trinity', title: 'Lesson 2: The Holy Trinity', category: 'catechism', sort: 2,
    body: [
      Q('Is there only one God?', 'Yes, there is only one God.'),
      Q('How many Persons are there in God?', 'There are three Persons in one God: the Father, the Son and the Holy Spirit.'),
      Q('What do we call the three Persons in one God?', 'We call them the Blessed Trinity.'),
      Q('How do we honour the Blessed Trinity?', 'We honour the Blessed Trinity when we make the Sign of the Cross and pray the Glory Be.'),
    ] },
  { key: 'catechism-3-jesus', title: 'Lesson 3: Jesus Christ Our Saviour', category: 'catechism', sort: 3,
    body: [
      Q('Who is Jesus Christ?', 'Jesus Christ is the Son of God who became man for our sake.'),
      Q('Who is the mother of Jesus?', 'The Blessed Virgin Mary is the mother of Jesus.'),
      Q('Why did Jesus come into the world?', 'Jesus came to save us from sin and to open for us the gates of heaven.'),
      Q('How did Jesus save us?', 'Jesus saved us by his suffering and death on the cross and by his resurrection from the dead.'),
      Q('What do we call the day Jesus rose from the dead?', 'We call it Easter Sunday.'),
    ] },
  { key: 'catechism-4-church', title: 'Lesson 4: The Church', category: 'catechism', sort: 4,
    body: [
      Q('What is the Church?', 'The Church is the family of God’s people, founded by Jesus Christ, who are baptised and share the same faith and sacraments.'),
      Q('Who is the head of the Church on earth?', 'The Pope, the successor of Saint Peter, is the visible head of the Church on earth.'),
      Q('Who leads our diocese and our parish?', 'Our Bishop leads the diocese, and our Parish Priest cares for our parish in his name.'),
      Q('What are the four marks of the Church?', 'The Church is One, Holy, Catholic and Apostolic.'),
    ] },
  { key: 'catechism-5-sacraments', title: 'Lesson 5: The Sacraments', category: 'catechism', sort: 5,
    body: [
      Q('What is a sacrament?', 'A sacrament is an outward sign, given by Christ, through which we receive God’s grace.'),
      Q('How many sacraments are there?', 'There are seven sacraments.'),
      Q('Name the seven sacraments.', 'Baptism, Confirmation, Holy Eucharist, Penance (Confession), Anointing of the Sick, Holy Orders and Matrimony.'),
      Q('What does Baptism do for us?', 'Baptism takes away original sin, makes us children of God and members of the Church.'),
    ] },
  { key: 'catechism-6-confession', title: 'Lesson 6: The Sacrament of Penance', category: 'catechism', sort: 6,
    body: [
      Q('What is sin?', 'Sin is any thought, word, deed or omission against the law of God.'),
      Q('What is the sacrament of Penance?', 'Penance, or Confession, is the sacrament in which our sins committed after Baptism are forgiven by God through the priest.'),
      Q('What must we do to make a good confession?', 'We must examine our conscience, be sorry for our sins, confess them honestly to the priest, resolve not to sin again, and do the penance the priest gives us.'),
      Q('Must we make our first confession before First Holy Communion?', 'Yes. We prepare for First Holy Communion by making a good first confession.'),
    ] },
  { key: 'catechism-7-eucharist', title: 'Lesson 7: The Holy Eucharist', category: 'catechism', sort: 7,
    body: [
      Q('What is the Holy Eucharist?', 'The Holy Eucharist is the sacrament in which Jesus Christ is truly present, Body and Blood, Soul and Divinity, under the appearances of bread and wine.'),
      Q('When did Jesus give us the Holy Eucharist?', 'Jesus gave us the Holy Eucharist at the Last Supper, the night before he died.'),
      Q('When does the bread and wine become the Body and Blood of Christ?', 'At the consecration of the Mass, when the priest says the words of Jesus.'),
      Q('What do we call receiving the Holy Eucharist?', 'We call it Holy Communion.'),
    ] },
  { key: 'catechism-8-mass', title: 'Lesson 8: The Holy Mass', category: 'catechism', sort: 8,
    body: [
      Q('What is the Mass?', 'The Mass is the sacrifice of Jesus on the cross made present on the altar, and the holy meal in which we receive him.'),
      Q('What are the two main parts of the Mass?', 'The Liturgy of the Word and the Liturgy of the Eucharist.'),
      Q('When must Catholics go to Mass?', 'Catholics must go to Mass every Sunday and on holy days of obligation.'),
      Q('How should we behave in church?', 'We should be quiet, reverent and attentive, genuflect towards the tabernacle, and take part in the prayers and songs.'),
    ] },
  { key: 'catechism-9-receiving', title: 'Lesson 9: How to Receive Holy Communion', category: 'catechism', sort: 9,
    body: [
      Q('What must we do to receive Holy Communion worthily?', 'We must be in a state of grace, believe that it is truly Jesus, and keep the Eucharistic fast.'),
      Q('What is the Eucharistic fast?', 'We do not eat or drink anything except water and medicine for one hour before Holy Communion.'),
      Q('What does the priest or minister say when giving Holy Communion?', 'He says: The Body of Christ.'),
      Q('What do we answer?', 'We answer: Amen.'),
      Q('What should we do after receiving Holy Communion?', 'We return to our place quietly and spend time thanking and talking to Jesus in our heart.'),
    ] },
];

// The four sets of Rosary mysteries. Meditations are original short reflections.
export const MYSTERIES = {
  joyful: {
    label: 'Joyful Mysteries', days: [1, 6],
    items: [
      { title: 'The Annunciation', fruit: 'Humility', ref: 'Luke 1:26-38', med: 'The angel Gabriel brings God’s message to Mary, and she answers yes. Let us ask for the grace to say yes to God in our daily lives.' },
      { title: 'The Visitation', fruit: 'Love of neighbour', ref: 'Luke 1:39-56', med: 'Mary hurries to help her cousin Elizabeth. Let us ask for a heart that notices and serves people in need.' },
      { title: 'The Nativity of our Lord', fruit: 'Poverty of spirit', ref: 'Luke 2:1-20', med: 'Jesus is born in a stable in Bethlehem. Let us ask to be free from attachment to riches and to welcome Christ simply.' },
      { title: 'The Presentation in the Temple', fruit: 'Obedience', ref: 'Luke 2:22-38', med: 'Mary and Joseph present Jesus in the Temple according to the Law. Let us ask for the grace of faithful obedience.' },
      { title: 'The Finding of Jesus in the Temple', fruit: 'Joy in finding Jesus', ref: 'Luke 2:41-52', med: 'After three days of searching, Mary and Joseph find Jesus in his Father’s house. Let us ask always to seek Jesus and to find him.' },
    ],
  },
  sorrowful: {
    label: 'Sorrowful Mysteries', days: [2, 5],
    items: [
      { title: 'The Agony in the Garden', fruit: 'Sorrow for sin', ref: 'Matthew 26:36-46', med: 'Jesus prays in Gethsemane: not my will but yours be done. Let us ask for true sorrow for sin and trust in the Father’s will.' },
      { title: 'The Scourging at the Pillar', fruit: 'Purity', ref: 'John 19:1', med: 'Jesus is cruelly scourged for our sins. Let us ask for purity of body and mind.' },
      { title: 'The Crowning with Thorns', fruit: 'Moral courage', ref: 'Matthew 27:27-31', med: 'The soldiers mock Jesus with a crown of thorns. Let us ask for courage to stand for what is right.' },
      { title: 'The Carrying of the Cross', fruit: 'Patience', ref: 'Luke 23:26-32', med: 'Jesus carries his heavy cross to Calvary. Let us ask for patience in carrying our own crosses.' },
      { title: 'The Crucifixion and Death of our Lord', fruit: 'Perseverance', ref: 'Luke 23:33-46', med: 'Jesus dies on the cross, forgiving those who crucified him. Let us ask for perseverance and a forgiving heart.' },
    ],
  },
  glorious: {
    label: 'Glorious Mysteries', days: [0, 3],
    items: [
      { title: 'The Resurrection', fruit: 'Faith', ref: 'Matthew 28:1-10', med: 'Jesus rises from the dead on the third day. Let us ask for a strong and living faith.' },
      { title: 'The Ascension', fruit: 'Hope', ref: 'Acts 1:6-11', med: 'Jesus ascends into heaven and promises to return. Let us ask for hope in the life to come.' },
      { title: 'The Descent of the Holy Spirit', fruit: 'Love of God', ref: 'Acts 2:1-13', med: 'The Holy Spirit comes upon Mary and the apostles at Pentecost. Let us ask for the gifts of the Holy Spirit.' },
      { title: 'The Assumption of Mary', fruit: 'Grace of a happy death', ref: 'Revelation 12:1', med: 'Mary is taken up body and soul into heaven. Let us ask for the grace to die in God’s friendship.' },
      { title: 'The Coronation of Mary', fruit: 'Trust in Mary’s intercession', ref: 'Revelation 12:1', med: 'Mary is crowned Queen of Heaven and Earth. Let us ask for trust in her motherly care.' },
    ],
  },
  luminous: {
    label: 'Luminous Mysteries', days: [4],
    items: [
      { title: 'The Baptism of Jesus in the Jordan', fruit: 'Openness to the Holy Spirit', ref: 'Matthew 3:13-17', med: 'The Father declares: This is my beloved Son. Let us ask to live faithfully as baptised children of God.' },
      { title: 'The Wedding at Cana', fruit: 'To Jesus through Mary', ref: 'John 2:1-11', med: 'At Mary’s request Jesus turns water into wine. Let us ask to do whatever he tells us.' },
      { title: 'The Proclamation of the Kingdom', fruit: 'Repentance and trust in God', ref: 'Mark 1:14-15', med: 'Jesus calls all to repent and believe the Good News. Let us ask for a converted heart.' },
      { title: 'The Transfiguration', fruit: 'Desire for holiness', ref: 'Matthew 17:1-8', med: 'Jesus shines with glory on the mountain. Let us ask for the desire to become holy.' },
      { title: 'The Institution of the Eucharist', fruit: 'Adoration', ref: 'Luke 22:14-20', med: 'At the Last Supper Jesus gives us his Body and Blood. Let us ask for deep love of the Holy Eucharist.' },
    ],
  },
};

export const MYSTERY_ORDER = ['joyful', 'luminous', 'sorrowful', 'glorious'];
