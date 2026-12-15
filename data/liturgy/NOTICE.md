# Liturgical data

`calendar.json` and `lectionary-en.json` are derived from the
[Liturgical Calendar API](https://github.com/Liturgical-Calendar/LiturgicalCalendarAPI)
by John R. D'Orazio and contributors, licensed under the Apache License 2.0
(see `LICENSE-LiturgicalCalendarAPI.txt`). They hold feast dates, ranks, colours and
lectionary references (not reading texts). Converted into compact form for Parish Connect.
Nigerian proper celebrations are added in `lib/liturgy/nigeria.js`.

Bible texts in `data/bible/` are public domain: the World English Bible British Edition (eBible.org), with the Catholic books and God's name rendered "the LORD" (six verses of Greek Daniel 9 changed from "Yahweh" for Catholic use; other books are unchanged)
and the Douay-Rheims 1899 American Edition, via the open-bibles collection
(https://github.com/seven1m/open-bibles). "World English Bible" is a trademark of eBible.org;
the text is used unchanged.
