// Part 5 内蔵問題
// (1) 手書き問題：[問題文, [A,B,C,D], 正解index, 解説]
window.BANK_P5 = [
["The meeting has been postponed ___ next Monday.", ["until", "by", "during", "since"], 0, "「〜まで（ずっと）延期」＝until。by は「〜までに（期限）」。"],
["Please submit your expense report ___ Friday.", ["by", "until", "within", "for"], 0, "期限「〜までに」＝by。until は継続。"],
["___ the heavy rain, the outdoor event was held as planned.", ["Despite", "Although", "Because", "Unless"], 0, "後ろが名詞（the heavy rain）なので前置詞 Despite。Although は後ろに文（主語＋動詞）が来る。"],
["___ it was raining, the event was held outdoors.", ["Although", "Despite", "Because of", "In spite of"], 0, "後ろが文（it was raining）なので接続詞 Although。"],
["Mr. Sato has worked at the company ___ 2015.", ["since", "for", "from", "during"], 0, "現在完了＋起点の年＝since。for は期間（for ten years）。"],
["Ms. Chen has been the manager ___ five years.", ["for", "since", "at", "by"], 0, "期間＝for。"],
["All employees must wear their ID badges ___ they are in the building.", ["while", "during", "between", "throughout"], 0, "後ろが文なので接続詞 while。during は前置詞。"],
["The store will be closed ___ the holiday period.", ["during", "while", "when", "as"], 0, "後ろが名詞なので前置詞 during。"],
["If you have any questions, please contact ___ directly.", ["me", "my", "mine", "myself"], 0, "動詞 contact の目的語＝目的格 me。"],
["Ms. Kim prepared the presentation ___.", ["herself", "her", "hers", "she"], 0, "「自分で」＝再帰代名詞 herself。文が完成しているので強調用法。"],
["The client was pleased with ___ new design.", ["our", "us", "ours", "ourselves"], 0, "名詞 design の前＝所有格 our。"],
["The report ___ by the finance team last week.", ["was reviewed", "reviewed", "is reviewing", "has reviewed"], 0, "報告書は「確認される」側＋last week（過去）→受動態の過去 was reviewed。"],
["By the time the CEO arrives, we ___ the preparations.", ["will have finished", "finished", "have finished", "had finished"], 0, "未来のある時点までに完了＝未来完了 will have finished。"],
["The new software ___ next month.", ["will be released", "released", "has released", "was releasing"], 0, "next month（未来）＋ソフトは「リリースされる」側→未来の受動態。"],
["If the shipment ___ late, we will contact the supplier.", ["arrives", "will arrive", "arrived", "arriving"], 0, "時・条件の副詞節では未来のことも現在形。"],
["Neither the manager ___ the assistant was available.", ["nor", "or", "and", "but"], 0, "neither A nor B のセット。"],
["Both the hotel ___ the conference center are near the station.", ["and", "or", "nor", "but"], 0, "both A and B のセット。"],
["You can pay either by credit card ___ in cash.", ["or", "and", "nor", "but"], 0, "either A or B のセット。"],
["The seminar was ___ informative that many people asked for more sessions.", ["so", "such", "very", "too"], 0, "so ＋形容詞＋ that 〜（とても〜なので…）。such は such a ＋名詞。"],
["It was ___ a successful event that we plan to hold it again.", ["such", "so", "very", "much"], 0, "such a ＋形容詞＋名詞＋ that 〜。"],
["The candidate ___ we interviewed yesterday has accepted the offer.", ["whom", "whose", "which", "what"], 0, "人が先行詞で、interviewed の目的語が欠けている→whom（who でも可）。"],
["The company, ___ headquarters are in Osaka, is expanding overseas.", ["whose", "which", "who", "that"], 0, "後ろが名詞（headquarters）で「その会社の本社」→所有格の whose。"],
["This is the office ___ I worked when I was in London.", ["where", "which", "what", "who"], 0, "後ろが完全な文（I worked）で場所が先行詞→関係副詞 where。"],
["Employees are encouraged ___ the training session.", ["to attend", "attending", "attend", "attended"], 0, "be encouraged to do（〜するよう勧められる）。"],
["The manager suggested ___ the meeting to Thursday.", ["moving", "to move", "move", "moved"], 0, "suggest の後ろは動名詞（suggest doing）。"],
["We look forward to ___ you at the event.", ["seeing", "see", "seen", "be seen"], 0, "look forward to の to は前置詞→動名詞 seeing。"],
["Mr. Tanaka is responsible ___ training new staff.", ["for", "to", "with", "of"], 0, "be responsible for 〜（〜の責任がある）。"],
["The price of the tour includes meals ___ transportation.", ["as well as", "as long as", "as soon as", "as far as"], 0, "A as well as B（BだけでなくAも）。後ろが名詞。"],
["Please call the front desk ___ you need anything.", ["if", "unless", "whether", "despite"], 0, "「もし〜なら」＝if。"],
["The deal will not be completed ___ both parties sign the contract.", ["unless", "if", "because", "although"], 0, "「〜しない限り」＝unless。"],
["___ the new policy, all visitors must sign in at the front desk.", ["Under", "Among", "Beside", "Toward"], 0, "under the policy（方針のもとで）。"],
["The package was delivered ___ the wrong address.", ["to", "at", "on", "in"], 0, "deliver A to B（BへAを届ける）。"],
["Ms. Ross will be ___ charge of the Tokyo office.", ["in", "on", "at", "for"], 0, "in charge of（〜を担当して）。"],
["The conference room is available ___ request.", ["upon", "under", "within", "over"], 0, "upon request（要望があれば）。"],
["The sales figures were ___ than expected.", ["higher", "highest", "high", "highly"], 0, "than があるので比較級。"],
["This is the ___ product we have ever launched.", ["most popular", "more popular", "popular", "popularity"], 0, "the ＋最上級＋ we have ever 〜。"],
["Each of the participants ___ a certificate.", ["receives", "receive", "receiving", "have received"], 0, "Each of 〜 は単数扱い→receives。"],
["The number of applicants ___ increased this year.", ["has", "have", "are", "were"], 0, "the number of 〜（〜の数）は単数扱い。a number of 〜（多くの〜）は複数扱い。"],
["A number of employees ___ working from home.", ["are", "is", "has", "was"], 0, "a number of 〜（多くの〜）は複数扱い。"],
["The marketing team has ___ completed the survey.", ["already", "yet", "still", "ever"], 0, "肯定文の現在完了で「もう」＝already。yet は否定文・疑問文。"],
["The new branch has not opened ___.", ["yet", "already", "still", "ever"], 0, "否定文の「まだ」＝yet（文末）。"],
["Please ___ the attached document before the meeting.", ["review", "reviewing", "reviewed", "to review"], 0, "Please ＋動詞の原形（命令文）。"],
["The company plans to ___ its services to rural areas.", ["extend", "attend", "intend", "pretend"], 0, "サービスを拡大する＝extend。語彙問題。"],
["All flights were canceled due to ___ weather conditions.", ["severe", "several", "severely", "severity"], 0, "名詞 conditions の前→形容詞。severe（厳しい）と several（いくつかの）のひっかけ。"],
["The hotel ___ a free shuttle service to the airport.", ["provides", "provides for", "provides with", "provider"], 0, "provide A（Aを提供する）。provide A with B の形もあるがここは目的語が直接。"],
["Ms. Lopez was ___ to the position of vice president.", ["promoted", "promoting", "promotion", "promote"], 0, "be promoted to 〜（〜に昇進する）。"],
["The workshop is designed for employees ___ want to improve their writing skills.", ["who", "which", "whose", "whom"], 0, "人が先行詞で want の主語が欠けている→who。"],
["Applications must be received no ___ than March 31.", ["later", "late", "latest", "lately"], 0, "no later than 〜（遅くとも〜までに）。頻出の決まり文句。"],
["The renovation is expected to take ___ six months.", ["approximately", "approximate", "approximation", "approximated"], 0, "数字の前で「約」→副詞 approximately。"],
["___ you need further assistance, please contact our support team.", ["Should", "Would", "Could", "Might"], 0, "If you should need の倒置で Should you need。TOEIC頻出。"],
["Not only did sales increase, ___ costs also decreased.", ["but", "and", "or", "so"], 0, "not only A but (also) B。"],
["The office will be closed on Monday, ___ is a national holiday.", ["which", "what", "who", "where"], 0, "カンマ＋関係代名詞（非制限用法）で前の Monday を受ける。what に非制限用法はない。"],
["Visitors are asked to refrain ___ using their phones in the library.", ["from", "to", "of", "with"], 0, "refrain from doing（〜を控える）。"],
["The new system will allow staff ___ their schedules online.", ["to manage", "managing", "manage", "managed"], 0, "allow A to do（Aが〜するのを可能にする）。"],
["The manager had her assistant ___ the documents.", ["copy", "to copy", "copied", "copying"], 0, "使役 have A do（Aに〜させる）。"],
["The documents need to be ___ before Friday.", ["signed", "signing", "sign", "signature"], 0, "be ＋過去分詞（署名される）。"],
["___ to the event is free for all employees.", ["Admission", "Admit", "Admitted", "Admitting"], 0, "文の主語になる名詞 Admission（入場）。"],
["The survey results were ___ different from last year's.", ["considerably", "considerable", "consideration", "consider"], 0, "形容詞 different を修飾→副詞。"],
["The board approved the budget ___ a few minor changes.", ["with", "within", "without", "among"], 0, "with a few changes（いくつかの変更を加えて）。文脈から承認された＋変更あり。"],
["Mr. Ali will give a short speech ___ the beginning of the ceremony.", ["at", "on", "in", "by"], 0, "at the beginning of 〜（〜の初めに）。"]
];

// (2) 品詞問題の組み合わせ生成：語族ごとに4語＋文のリスト [文, 正解index, 理由コード]
window.P5_REASONS = {
  a1: "冠詞・所有格と名詞のあいだ → 名詞を修飾する形容詞",
  a2: "be動詞などの後ろで主語の状態を説明 → 形容詞",
  a3: "名詞の前に置いて名詞を修飾 → 形容詞",
  n1: "冠詞・所有格・形容詞の後ろ → 名詞",
  n2: "前置詞の後ろ → 名詞",
  n3: "文の主語になる → 名詞",
  n4: "名詞＋名詞の複合名詞 → 名詞",
  v2: "助動詞・to の後ろ → 動詞の原形",
  v3: "命令文（Please など）→ 動詞の原形",
  d1: "文の要素がそろっていて動詞を後ろから修飾 → 副詞",
  d2: "形容詞・過去分詞の前で修飾 → 副詞",
  d3: "主語と動詞のあいだ、助動詞と動詞のあいだで動詞を修飾 → 副詞",
  d5: "数字の前で「約〜」→ 副詞"
};
window.P5_FAMILIES = [
[["decide","decision","decisive","decisively"],[
 ["The board will ___ on the merger next week.",0,"v2"],
 ["The manager made a quick ___ to hire more staff.",1,"n1"],
 ["Ms. Park acted ___ when the problem occurred.",3,"d1"],
 ["Her ___ leadership helped the team through the crisis.",2,"a1"]]],
[["succeed","success","successful","successfully"],[
 ["The product launch was highly ___.",2,"a2"],
 ["The team ___ completed the project ahead of schedule.",3,"d3"],
 ["The ___ of the campaign surprised everyone.",1,"n1"],
 ["We hope to ___ in the Asian market.",0,"v2"]]],
[["impress","impression","impressive","impressively"],[
 ["The new office design is very ___.",2,"a2"],
 ["The candidate made a strong ___ on the interviewers.",1,"n1"],
 ["The sales team performed ___ this quarter.",3,"d1"],
 ["The goal of the presentation is to ___ potential investors.",0,"v2"]]],
[["expand","expansion","expansive","expansively"],[
 ["The company plans to ___ its operations overseas.",0,"v2"],
 ["The ___ of the factory will create 200 new jobs.",1,"n1"]]],
[["create","creation","creative","creatively"],[
 ["We are looking for a ___ designer to join our team.",2,"a1"],
 ["The team solved the problem ___.",3,"d1"],
 ["The ___ of a new department was announced yesterday.",1,"n1"],
 ["Ms. Ito was asked to ___ a new logo for the brand.",0,"v2"]]],
[["produce","production","productive","productively"],[
 ["Yesterday's meeting was very ___.",2,"a2"],
 ["___ at the plant increased by 15 percent last year.",1,"n3"],
 ["The factory will ___ 5,000 units a day.",0,"v2"]]],
[["compete","competition","competitive","competitively"],[
 ["The company offers ___ salaries and benefits.",2,"a3"],
 ["___ in the smartphone market is intense.",1,"n3"],
 ["Our products are ___ priced.",3,"d2"],
 ["Five firms will ___ for the government contract.",0,"v2"]]],
[["rely","reliance","reliable","reliably"],[
 ["We need a ___ supplier for these parts.",2,"a1"],
 ["The system has operated ___ for ten years.",3,"d1"],
 ["You can ___ on Mr. Wong to finish the task.",0,"v2"]]],
[["consider","consideration","considerable","considerably"],[
 ["Sales have increased ___ since April.",3,"d1"],
 ["The project required a ___ amount of time.",2,"a1"],
 ["Thank you for your ___ of our proposal.",1,"n1"],
 ["Please ___ our offer carefully.",0,"v3"]]],
[["attract","attraction","attractive","attractively"],[
 ["The hotel offers ___ rates for large groups.",2,"a3"],
 ["The castle is the city's main tourist ___.",1,"n4"],
 ["The products are ___ displayed in the shop window.",3,"d2"],
 ["The new campaign is designed to ___ younger customers.",0,"v2"]]],
[["significance","signify","significant","significantly"],[
 ["Costs have been reduced ___ this year.",3,"d1"],
 ["There was a ___ increase in profits.",2,"a1"],
 ["Few people understood the ___ of the discovery.",0,"n1"]]],
[["profit","profitable","profitably","profitability"],[
 ["The new branch became ___ within six months.",1,"a2"],
 ["The business has been run ___ for many years.",2,"d1"]]],
[["final","finally","finalize","finality"],[
 ["The contract was ___ signed after long negotiations.",1,"d2"],
 ["We need to ___ the schedule by Friday.",2,"v2"],
 ["Please submit your ___ report by Monday.",0,"a1"]]],
[["easy","easily","ease","easiness"],[
 ["The office is ___ accessible by train.",1,"d2"],
 ["The instructions are ___ to follow.",0,"a2"]]],
[["respond","response","responsive","responsively"],[
 ["We received a positive ___ from customers.",1,"n1"],
 ["Please ___ to the invitation by Friday.",0,"v3"],
 ["The hotel staff were very ___ to our requests.",2,"a2"]]],
[["promote","promotion","promotional","promotionally"],[
 ["Mr. Kim received a ___ to senior manager.",1,"n1"],
 ["The store mailed ___ materials to its customers.",2,"a3"],
 ["The campaign aims to ___ the new beverage.",0,"v2"]]],
[["complete","completion","completely","completeness"],[
 ["The renovation is now ___ finished.",2,"d2"],
 ["Upon ___ of the course, you will receive a certificate.",1,"n2"],
 ["Please ___ the form and return it to the front desk.",0,"v3"]]],
[["satisfy","satisfaction","satisfied","satisfactorily"],[
 ["Customer ___ is our top priority.",1,"n4"],
 ["Most guests were ___ with the service.",2,"a2"],
 ["The issue was resolved ___.",3,"d1"]]],
[["prefer","preference","preferable","preferably"],[
 ["Applicants should ___ have sales experience.",3,"d3"],
 ["Please indicate your seating ___ on the form.",1,"n4"]]],
[["cooperate","cooperation","cooperative","cooperatively"],[
 ["Thank you for your ___.",1,"n1"],
 ["The two departments worked ___ on the project.",3,"d1"],
 ["The staff at the warehouse were very ___.",2,"a2"]]],
[["depend","dependence","dependable","dependably"],[
 ["Ms. Lopez is a ___ employee.",2,"a1"],
 ["The schedule may ___ on the weather.",0,"v2"]]],
[["extend","extension","extensive","extensively"],[
 ["The hotel underwent ___ renovations last year.",2,"a3"],
 ["We have decided to ___ the deadline by one week.",0,"v2"],
 ["Mr. Hall has traveled ___ in Asia.",3,"d1"]]],
[["approximate","approximately","approximation","approximated"],[
 ["The flight takes ___ three hours.",1,"d5"]]],
[["inform","information","informative","informatively"],[
 ["The seminar was very ___.",2,"a2"],
 ["For more ___, please visit our website.",1,"n2"],
 ["We will ___ you of any changes.",0,"v2"]]],
[["necessary","necessarily","necessity","necessitate"],[
 ["Please bring all ___ documents to the interview.",0,"a3"],
 ["A higher price does not ___ mean better quality.",1,"d3"]]],
[["regular","regularly","regularity","regularize"],[
 ["The equipment is inspected ___.",1,"d1"],
 ["Our ___ customers receive a 10 percent discount.",0,"a1"]]],
[["careful","carefully","care","carefulness"],[
 ["Please read the instructions ___.",1,"d1"],
 ["A ___ review of the data is needed.",0,"a1"]]],
[["active","actively","activity","activate"],[
 ["The company is ___ seeking new partners.",1,"d2"],
 ["You must ___ your account before using it.",3,"v2"]]],
[["current","currently","currency","currents"],[
 ["Ms. Ward is ___ working on the annual report.",1,"d2"],
 ["Our ___ office is too small for the team.",0,"a1"]]],
[["perform","performance","performer","performed"],[
 ["Her ___ in the last quarter was excellent.",1,"n1"],
 ["The technicians will ___ routine maintenance on Saturday.",0,"v2"]]]
];
