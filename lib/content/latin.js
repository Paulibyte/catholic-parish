// Traditional Latin texts (public domain), keyed by prayer key.
// Same block format as the English library. Parts without Latin (e.g. a parish's own
// thanksgiving prayer) fall back to English automatically.

const T = (v, repeat) => (repeat ? { t: 'text', v, repeat } : { t: 'text', v });
const H = (v) => ({ t: 'heading', v });
const R = (v) => ({ t: 'rubric', v });
const VR = (v, r) => ({ t: 'vr', v, r });
const REF = (key, repeat) => (repeat ? { t: 'ref', key, repeat } : { t: 'ref', key });

export const LATIN = {
  'sign-of-the-cross': [T('In nomine Patris, et Filii, et Spiritus Sancti. Amen.')],
  'our-father': [T('Pater noster, qui es in caelis, sanctificetur nomen tuum. Adveniat regnum tuum. Fiat voluntas tua, sicut in caelo et in terra. Panem nostrum quotidianum da nobis hodie, et dimitte nobis debita nostra, sicut et nos dimittimus debitoribus nostris. Et ne nos inducas in tentationem, sed libera nos a malo. Amen.')],
  'hail-mary': [T('Ave Maria, gratia plena, Dominus tecum. Benedicta tu in mulieribus, et benedictus fructus ventris tui, Iesus. Sancta Maria, Mater Dei, ora pro nobis peccatoribus, nunc et in hora mortis nostrae. Amen.')],
  'glory-be': [T('Gloria Patri, et Filio, et Spiritui Sancto. Sicut erat in principio, et nunc, et semper, et in saecula saeculorum. Amen.')],
  'apostles-creed': [T('Credo in Deum Patrem omnipotentem, Creatorem caeli et terrae. Et in Iesum Christum, Filium eius unicum, Dominum nostrum, qui conceptus est de Spiritu Sancto, natus ex Maria Virgine, passus sub Pontio Pilato, crucifixus, mortuus, et sepultus, descendit ad inferos, tertia die resurrexit a mortuis, ascendit ad caelos, sedet ad dexteram Dei Patris omnipotentis, inde venturus est iudicare vivos et mortuos. Credo in Spiritum Sanctum, sanctam Ecclesiam catholicam, sanctorum communionem, remissionem peccatorum, carnis resurrectionem, vitam aeternam. Amen.')],
  'come-holy-spirit': [
    T('Veni, Sancte Spiritus, reple tuorum corda fidelium, et tui amoris in eis ignem accende.'),
    VR('Emitte Spiritum tuum, et creabuntur.', 'Et renovabis faciem terrae.'),
    T('Oremus. Deus, qui corda fidelium Sancti Spiritus illustratione docuisti, da nobis in eodem Spiritu recta sapere, et de eius semper consolatione gaudere. Per Christum Dominum nostrum. Amen.'),
  ],
  'guardian-angel': [T('Angele Dei, qui custos es mei, me tibi commissum pietate superna, hodie illumina, custodi, rege et guberna. Amen.')],
  'st-michael': [T('Sancte Michael Archangele, defende nos in proelio; contra nequitiam et insidias diaboli esto praesidium. Imperet illi Deus, supplices deprecamur: tuque, Princeps militiae caelestis, Satanam aliosque spiritus malignos, qui ad perditionem animarum pervagantur in mundo, divina virtute in infernum detrude. Amen.')],
  'grace-before-meals': [T('Benedic, Domine, nos et haec tua dona, quae de tua largitate sumus sumpturi. Per Christum Dominum nostrum. Amen.')],
  'grace-after-meals': [T('Agimus tibi gratias, omnipotens Deus, pro universis beneficiis tuis, qui vivis et regnas in saecula saeculorum. Amen.'), T('Fidelium animae, per misericordiam Dei, requiescant in pace. Amen.')],
  'eternal-rest': [VR('Requiem aeternam dona eis, Domine.', 'Et lux perpetua luceat eis.'), VR('Requiescant in pace.', 'Amen.'), T('Animae eorum et animae omnium fidelium defunctorum, per misericordiam Dei, requiescant in pace. Amen.')],

  angelus: [
    VR('Angelus Domini nuntiavit Mariae.', 'Et concepit de Spiritu Sancto.'),
    REF('hail-mary'),
    VR('Ecce ancilla Domini.', 'Fiat mihi secundum verbum tuum.'),
    REF('hail-mary'),
    VR('Et Verbum caro factum est.', 'Et habitavit in nobis.'),
    REF('hail-mary'),
    VR('Ora pro nobis, sancta Dei Genetrix.', 'Ut digni efficiamur promissionibus Christi.'),
    T('Oremus. Gratiam tuam, quaesumus, Domine, mentibus nostris infunde; ut qui, Angelo nuntiante, Christi Filii tui incarnationem cognovimus, per passionem eius et crucem ad resurrectionis gloriam perducamur. Per eundem Christum Dominum nostrum. Amen.'),
    REF('glory-be', 3),
  ],
  'regina-caeli': [
    VR('Regina caeli, laetare, alleluia.', 'Quia quem meruisti portare, alleluia.'),
    VR('Resurrexit, sicut dixit, alleluia.', 'Ora pro nobis Deum, alleluia.'),
    VR('Gaude et laetare, Virgo Maria, alleluia.', 'Quia surrexit Dominus vere, alleluia.'),
    T('Oremus. Deus, qui per resurrectionem Filii tui, Domini nostri Iesu Christi, mundum laetificare dignatus es, praesta, quaesumus, ut per eius Genetricem Virginem Mariam perpetuae capiamus gaudia vitae. Per eundem Christum Dominum nostrum. Amen.'),
  ],
  'hail-holy-queen': [
    T('Salve, Regina, Mater misericordiae, vita, dulcedo, et spes nostra, salve. Ad te clamamus, exsules filii Hevae. Ad te suspiramus, gementes et flentes in hac lacrimarum valle. Eia, ergo, advocata nostra, illos tuos misericordes oculos ad nos converte. Et Iesum, benedictum fructum ventris tui, nobis post hoc exsilium ostende. O clemens, O pia, O dulcis Virgo Maria.'),
    VR('Ora pro nobis, sancta Dei Genetrix.', 'Ut digni efficiamur promissionibus Christi.'),
  ],
  memorare: [T('Memorare, O piissima Virgo Maria, non esse auditum a saeculo, quemquam ad tua currentem praesidia, tua implorantem auxilia, tua petentem suffragia, esse derelictum. Ego tali animatus confidentia, ad te, Virgo virginum, Mater, curro, ad te venio, coram te gemens peccator assisto. Noli, Mater Verbi, verba mea despicere, sed audi propitia et exaudi. Amen.')],
  'sub-tuum': [T('Sub tuum praesidium confugimus, sancta Dei Genetrix. Nostras deprecationes ne despicias in necessitatibus nostris, sed a periculis cunctis libera nos semper, Virgo gloriosa et benedicta. Amen.')],

  'rosary-opening': [
    VR('Domine, labia mea aperies.', 'Et os meum annuntiabit laudem tuam.'),
    VR('Deus, in adiutorium meum intende.', 'Domine, ad adiuvandum me festina.'),
    REF('glory-be'),
  ],
  'fatima-prayer': [T('O mi Iesu, dimitte nobis debita nostra, libera nos ab igne inferni, conduc in caelum omnes animas, praesertim illas quae maxime indigent misericordia tua.')],
  'rosary-closing-prayer': [T('Oremus. Deus, cuius Unigenitus per vitam, mortem et resurrectionem suam nobis salutis aeternae praemia comparavit, concede, quaesumus, ut haec mysteria sacratissimo beatae Mariae Virginis Rosario recolentes, et imitemur quod continent, et quod promittunt assequamur. Per eundem Christum Dominum nostrum. Amen.')],

  'divine-mercy-chaplet': [
    R('Signum crucis.'),
    REF('sign-of-the-cross'), REF('our-father'), REF('hail-mary'), REF('apostles-creed'),
    ...[1, 2, 3, 4, 5].flatMap((n) => [
      H(`Decas ${['prima', 'secunda', 'tertia', 'quarta', 'quinta'][n - 1]}`),
      R('In grano maiore:'),
      T('Pater aeterne, offero tibi Corpus et Sanguinem, Animam et Divinitatem dilectissimi Filii tui, Domini nostri Iesu Christi, in propitiationem pro peccatis nostris et totius mundi.'),
      R('In granis minoribus:'),
      T('Pro dolorosa eius passione, miserere nobis et totius mundi.', 10),
        ...(n < 5 ? [{ t: 'interlude' }] : []),
    ]),
    H('Conclusio'),
    T('Sanctus Deus, Sanctus Fortis, Sanctus Immortalis, miserere nobis et totius mundi.', 3),
    T('Iesu, confido in te.'),
    REF('sign-of-the-cross'),
  ],

  'before-communion': [
    H('Ante Communionem'),
    T('Domine, non sum dignus, ut intres sub tectum meum, sed tantum dic verbo, et sanabitur anima mea.', 3),
  ],
  'after-communion': [
    H('Anima Christi'),
    T('Anima Christi, sanctifica me. Corpus Christi, salva me. Sanguis Christi, inebria me. Aqua lateris Christi, lava me. Passio Christi, conforta me. O bone Iesu, exaudi me. Intra tua vulnera absconde me. Ne permittas me separari a te. Ab hoste maligno defende me. In hora mortis meae voca me, et iube me venire ad te, ut cum Sanctis tuis laudem te in saecula saeculorum. Amen.'),
  ],
  'act-of-contrition': [T('Deus meus, ex toto corde paenitet me omnium meorum peccatorum, eaque detestor, quia peccando, non solum poenas a te iuste statutas promeritus sum, sed praesertim quia offendi te, summum bonum, ac dignum qui super omnia diligaris. Ideo firmiter propono, adiuvante gratia tua, de cetero me non peccaturum peccandique occasiones proximas fugiturum. Amen.')],
  'tantum-ergo': [
    T('Tantum ergo Sacramentum veneremur cernui: et antiquum documentum novo cedat ritui: praestet fides supplementum sensuum defectui.'),
    T('Genitori, Genitoque laus et iubilatio, salus, honor, virtus quoque sit et benedictio: procedenti ab utroque compar sit laudatio. Amen.'),
    VR('Panem de caelo praestitisti eis.', 'Omne delectamentum in se habentem.'),
    T('Oremus. Deus, qui nobis sub Sacramento mirabili passionis tuae memoriam reliquisti, tribue, quaesumus, ita nos Corporis et Sanguinis tui sacra mysteria venerari, ut redemptionis tuae fructum in nobis iugiter sentiamus. Qui vivis et regnas in saecula saeculorum. Amen.'),
  ],
};
