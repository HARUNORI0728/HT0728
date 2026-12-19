# 立ち絵 発注プロンプト集

画像生成AI向け。**「共通スタイル」＋「キャラ別」＋「表情」を1つにつなげて**貼り付けて使う。
プロンプト本文は英語（画像AIは英語のほうが安定するため）。

## 仕様

| 項目 | 指定 |
|---|---|
| 構図 | バストアップ（胸から上）、体はやや斜め、顔は正面寄り、視線はこちら |
| 縦横比 | 3:4（縦長）。1024×1365px 以上 |
| 背景 | 単色（白かグレー）。生成後に背景を透過して PNG にする |
| 枚数 | 1キャラにつき表情4種（normal / smile / angry / sad）。アリエルだけ「デレ顔」を足した5種（＋ dere） |
| ファイル名 | `assets/portraits/<ID>_<表情>.png`（例: `assets/portraits/eris_smile.png`。アリエルのデレ顔は `assets/portraits/ariel_dere.png`） |

画像がそろったらこの名前でリポジトリに置く。ゲームへの組み込みはこちらで行う（それまでは仮のドット絵を表示）。

## 絵柄を揃えるコツ

1. 最初に **エリスの normal** を納得いくまで作る。
2. その1枚を「スタイル参照（style reference / 画像参照）」に指定して残り全員を作る。
3. 表情差分は、そのキャラの normal を「キャラ参照」にして表情の一文だけ差し替える。アリエルの dere も同じ手順で作る。
4. seed を固定できるツールなら、キャラごとに同じ seed を使う。

共通スタイルには作品名や絵師名を入れていない（弾かれやすく絵柄が安定しないため、画風は言葉で指定している）。

## 共通スタイル（全員の先頭に付ける）

```
Character portrait for a Japanese tactical fantasy RPG, bust-up shot from the chest up, body turned slightly three-quarter, face toward the viewer, looking at the viewer. Clean anime illustration with crisp dark lineart, cel shading with soft gradient highlights, slightly muted medieval-fantasy color palette, detailed expressive eyes, elegant ornate costume design with metal trim. Soft light from the upper left. Plain flat light-gray background, no scenery, no text, no frame. Single character, centered, head fully inside the frame with a little space above the hair.
```

## ネガティブプロンプト（対応しているツールのみ）

```
text, watermark, signature, logo, frame, border, background scenery, multiple characters, full body, cropped head, extra fingers, deformed hands, 3d render, photorealistic, chibi, blurry, low quality
```

## 表情（末尾に1つ付ける）

| 表情 | 追加する一文 |
|---|---|
| normal | `Calm neutral expression, mouth closed.` |
| smile | `Warm gentle smile, eyes slightly narrowed.` |
| angry | `Angry determined expression, brows lowered, mouth slightly open as if shouting.` |
| sad | `Sad downcast expression, eyes lowered, brows raised in the middle.` |
| dere（アリエル専用） | `Tsundere expression, embarrassed and trying not to show it, light blush on the cheeks, lips pressed in a slight pout, eyes glancing away from the viewer, arms or hand held defensively near the chest.` |

## キャラ別

『無職転生』の原作キャラ。外見は言葉で指定してあるが、似せたい場合は各プロンプトの先頭に
`<キャラ名> from Mushoku Tensei,` を足すか、公式絵を「キャラ参照」に指定すると近づく。結婚候補と告白場面に出るキャラは必ず成人として描く。

### rudeus — ルーデウス（主人公・魔術師）
```
An 18-year-old young man with short light-brown hair, green eyes, a small mole under his left eye, gentle face with a slightly wry polite smile. Wearing a dark gray hooded mage robe with a high collar over a simple shirt, traveling style. Holding a large wooden staff topped with a big blue-green magic crystal beside his shoulder.
```

### eris — エリス（剣士）
```
A 20-year-old swordswoman with long vivid crimson-red hair tied in a high ponytail with long side locks, fierce red eyes, proud confident expression with a fearless grin. Athletic build. Wearing a black sleeveless battle top with a light leather chest guard, red and white trim, fingerless gloves. The hilt of a sword visible over her shoulder.
```

### ruijerd — ルイジェルド（スペルドの戦士）
```
A tall stoic warrior man who looks about 30, pale skin, a shaved bald head, a red jewel embedded in the center of his forehead, a long scar across his face, sharp calm eyes, stern expression. Muscular. Wearing a simple sleeveless tribal tunic and a white headband-like cloth, a worn travel cloak. Holding a white three-pronged spear upright beside him.
```
（補足：スペルド族本来の髪はエメラルドグリーン。髪ありで描く場合は `long emerald-green hair tied back` に差し替える）

### ghislaine — ギレーヌ（剣王）
```
A tall muscular beastwoman swordmaster in her thirties with dark brown skin, shoulder-length gray-silver hair, feline animal ears on top of her head, a black eyepatch over her right eye, one sharp golden eye, calm blunt expression. Wearing a minimal dark leather chest wrap and shoulder strap, a fur-trimmed half cloak. A large sword hilt visible behind her back.
```

### paul — パウロ（傭兵）
```
A handsome rugged man around 40 with short tousled brown hair, light stubble, tired but warm brown eyes, a roguish half smile. Wearing a worn leather cuirass over a white open-collar shirt, a brown travel cloak. Two sword hilts visible, one over the shoulder and one at the hip.
```

### roxy — ロキシー（水王級魔術師）
```
A petite adult woman mage with a youthful face, long water-blue hair in two long braids, sleepy calm blue eyes, composed expression. Wearing a large brown wide-brimmed pointed witch hat, a white and brown mage robe with a short cape. Holding a tall wooden staff with a blue crystal.
```

### elinalise — エリナリーゼ（盾剣士）
```
An elegant adult elf woman with long pointed ears, voluminous blonde hair in large drill curls, emerald eyes, confident flirtatious smile. Wearing refined light plate armor with a deep green and white dress underneath, ornate gold trim. A slim sword at her side and the edge of a small round shield visible.
```

### sylphiette — シルフィエット（万能型の魔術師）
```
An 18-year-old slender woman with short white hair, slightly pointed ears, soft red-brown eyes, composed and dignified bearing with a faint confident smile. Wearing a white and pale green mage's tunic with a short cloak, a small pendant, a pair of dark sunglasses pushed up on her head. Holding a short wand ready in one hand, held upright in a poised stance.
```

### luke — ルーク（騎士）
```
A handsome 21-year-old noble knight with neat medium-length brown hair, sharp confident eyes, charming smirk. Wearing polished silver plate armor with blue cloth and gold trim, a royal guard's blue cape with a crest clasp. A lance resting on his shoulder.
```

### sara — サラ（弓兵）
```
A 19-year-old adventurer archer with short blonde hair, sharp blue eyes, guarded slightly sulky expression. Wearing a light green hunter's tunic with a brown leather chest guard and arm bracer, a short hooded cape. The top of a bow and a quiver of arrows visible behind her back.
```

### zanoba — ザノバ（神子）
```
A tall lanky prince in his late twenties with a long narrow face, light brown hair combed back, small round glasses, an eccentric enthusiastic grin. Wearing an ornate but slightly rumpled royal coat in dark red and gold with a white cravat. Cradling a small hand-carved figurine carefully in one hand.
```

### cliff — クリフ（神撃術師）
```
A short 20-year-old young priest with dark brown hair, a black eyepatch over one eye, proud serious expression, chin slightly raised. Wearing white and gold Millis church vestments with a high collar and a holy emblem on the chest. Holding a closed holy book.
```

### linia — リニア（盗賊）
```
A 20-year-old cat beastwoman with tanned skin, medium-length sandy brown hair, cat ears on top of her head, golden slit-pupil eyes, mischievous fanged grin. Wearing a short sporty sleeveless top with a light leather harness, a red scarf, fingerless gloves. Unarmed, no weapons: one clawed hand raised in a playful fighting pose with sharp claws clearly visible, grin showing prominent fangs.
```
（獣族は牙と爪で戦う設定のため武器は持たせない）

### ariel — アリエル（アスラ王国の王女）
```
An adult princess in her early twenties with long wavy golden-blonde hair, a regal dignified bearing, composed and slightly haughty expression. Wearing an elegant royal gown with a fitted bodice and fine gold embroidery, a small jeweled accessory in her hair.
```
（要確認：瞳の色、ドレスの色と細部、髪飾りの有無。上は原作の確実な部分である金髪の王女像のみ断定している）
※ 表情は normal / smile / angry / sad に加えて `dere` を作る。

### pursena — プルセナ（犬系の獣族。リニアの相棒）
```
An adult dog beastwoman adventurer with floppy dog ears on top of her head, a fluffy dog tail visible behind her, lively energetic expression with a toothy grin showing fangs. Athletic build. Unarmed, no weapons: one clawed hand raised in a fighting stance with sharp claws clearly visible. Wearing light, easy-to-move adventurer clothing.
```
（要確認：髪色・髪型、瞳の色、肌の色、耳の形（垂れ耳か立ち耳か）、服装の色と細部）

### isolde — イゾルテ（水神流の女性剣士）
```
An adult swordswoman in a calm, disciplined stance with a focused composed expression. Wearing practical swordsman's clothing suited to fluid, precise movement. A sword at her side, one hand resting on its hilt.
```
（要確認：髪色・髪型、瞳の色、年齢の見た目、服装、剣の種類。外見の原作設定は確信が持てないため上は構えと役割のみ。打合せメモでも原作設定は要確認）

### perugius — ペルギウス（甲龍王。空中城塞の主）
```
A tall, imposing adult man with silver hair and golden eyes, a regal, severe and dignified expression, the bearing of an ancient dragon king. Wearing ornate white royal robes with a long mantle and elaborate gold trim.
```
（要確認：髪型、装飾や紋様の細部、持ち物（武器・杖の有無））

### orsted — オルステッド（敵として登場。龍神）
```
A tall imposing adult man with silver-white hair, sharp golden eyes with small pupils, a naturally frightening glare and a cold stern expression, an overwhelming menacing presence. Wearing a long white coat with a high collar over dark clothes.
```
（要確認：コートの細部と装飾、兜を被った姿にするか素顔にするか。敵として登場するため、表情は angry を強めにしてよい）

## 追加で発注すると良いもの（任意）

| 素材 | プロンプトの要点 |
|---|---|
| タイトル画面 | `Wide fantasy key visual, a vast empty green grassland under a wide sky at dawn with the faint ruins of a city wall in the distance and a small refugee camp with tents, banner-like composition, empty space in the center for a title logo, anime background painting style, no characters, no text.` （16:9） |
| 会話背景（6種ほど） | 難民キャンプ・草原・森・城塞跡・迷宮・野営の夜。`Anime background painting, no characters, no text, 16:9` を付ける |
| イベント絵（結婚候補7人の告白） | 下の「イベント絵」の節を参照 |
| イベント絵（嫁同士が拠点で集まる場面・余力枠） | 下の「イベント絵」の節を参照 |

## イベント絵（告白場面）

結婚候補7人の告白場面を各1枚、16:9。支援ランクSの人から、章ごとの告白イベントで選ぶ想定。
場面は本作用の書き下ろしで、原作の特定の場面は再現しない。全年齢向け（抱擁や手を取る程度まで）。
各プロンプトの先頭に、そのキャラの「キャラ別」の外見文を付ける（共通スタイルは立ち絵用なので、イベント絵では背景と構図の指定に置き換える）。
ルーデウスは後ろ姿か画面端に置き、相手を主役にする。

イベント絵の共通スタイル（先頭に付ける）:
```
Wide cinematic anime illustration for a Japanese tactical fantasy RPG event scene, 16:9, clean crisp lineart, cel shading with soft gradient lighting, slightly muted medieval-fantasy palette, wholesome and tender mood, no text, no frame.
```

| ID | プロンプト（キャラ別の外見文の後ろに続ける） |
|---|---|
| sylphiette | `Late afternoon golden light on a quiet grassy hill above the refugee camp, medium shot, she faces a young man seen from behind at the edge of the frame and holds her wand against her chest, looking up at him with a gentle, slightly teary smile.` |
| roxy | `Night in a small lantern-lit courtyard of the camp, medium shot, she stands under a warm lamp holding her staff with both hands, looking at the viewer with a soft blush and a rare, shy smile.` |
| eris | `Sunrise on an open training ground, wide shot with long shadows, she plants her sword tip in the ground and holds her hand out toward the viewer, grinning boldly with a slight blush.` |
| sara | `Early evening beside a stream in a forest clearing, medium shot, she sits on a rock with her bow resting beside her, looking away with a sulky blush that is breaking into a small honest smile.` |
| linia | `Evening on the rooftop of a camp tent, wide shot with the sunset glow, she sits with her legs swinging and her red scarf fluttering, reaching a clawed hand out to the viewer with a playful but sincere smile.` |
| pursena | `Midday in a flower field at the edge of the camp, medium shot, she walks toward the viewer with her ears perked and tail wagging, hands clasped behind her back, with a bright, slightly nervous smile.` |
| ariel | `Dusk in a small stone garden of the camp with soft lantern light, medium shot, she turns her face away with a deep blush and a pout, yet reaches out and takes the viewer's hand, flustered but honest (dere expression).` |

### 余力枠：嫁同士が拠点で集まる場面
| 素材 | プロンプトの要点 |
|---|---|
| 嫁同士の集合 | `Cozy gathering in the refugee camp common tent in the evening, wide shot, several women (use up to three of the heroines' appearance prompts) sitting around a table sharing tea and sweets, laughing and chatting, warm lantern light, comedic and friendly atmosphere.` （16:9） |

### イベント絵（シルフィエット・エリス専用。2026-11-16 追加）

打合せ（`design/hearing-notes.md`）で追加が決まった7枚。置き場所は `assets/events/<ID>.png`、16:9、全年齢向け。場面は本作用の書き下ろし。
プロンプトは「イベント絵の共通スタイル」→ そのキャラの外見文（sylphiette／eris。**武器や杖は場面の指定にあるときだけ持たせる。サングラスは付けない**）→ 下の場面文、の順に並べる。ルーデウスは後ろ姿か画面端。
優先順：ev_sylphie_sapling → ev_sylphie_sapling2 → ev_sylphie_wedding → ev_eris_sheathe → ev_eris_wedding → ev_sylphie_rearguard → ev_sylphie_companion。

| ID | 場面（台本の場所） | 場面文 |
|---|---|---|
| ev_sylphie_reveal | 第4章の終幕。フードを外す（指定済み） | `Dusk at a ruined chapel gate, medium shot, she lowers her cloak hood to reveal short white hair, looking at the viewer with a frightened, hopeful, trembling smile, wind stirring her hair.` |
| ev_sylphie_sapling | 第4章の幕間「丘の木の下で」。苗木を植える | `Sunset on a bare hill with the ruined village far below, wide shot, she kneels in the soil and gently pats earth around a tiny sapling, a young man seen from behind kneeling beside her at the edge of the frame, she looks up with a soft, relieved smile.` |
| ev_sylphie_rearguard | 第8章・戦闘中④。殿を引き受ける | `Collapsing underground labyrinth with falling rubble and glowing crystal light, dynamic wide shot, she stands alone between the viewer and the crumbling tunnel, wand raised, wind magic swirling around her white hair and cloak, glancing back over her shoulder with a determined, gentle smile.` |
| ev_sylphie_sapling2 | ふたりの時間・シルフィエット・3。育った苗木 | `Quiet dusk on the same hill, medium shot, a knee-high sapling in the foreground, she crouches beside it with fingertips on its leaves while the burnt village lies below, turning to the viewer with a calm, hopeful expression, a young man at the edge of the frame.` |
| ev_sylphie_wedding | 後日談・シルフィエット（結婚）。家と若木 | `Golden evening on the hill beside a small new house with a lit window, medium shot, she carries a water pail toward a young tree, her white hair uncovered and shining in the wind, looking at the viewer with a shy, deeply happy smile.` |
| ev_sylphie_companion | 後日談・シルフィエット（仲間）。若木の背を測る | `Harvest-season afternoon on the hill, medium shot, she stands alone beside a young tree and measures its height against her palm, looking at the viewer with a gentle smile that carries a hint of wistfulness, golden light and drifting leaves.` |
| ev_eris_sheathe | 第9章の終幕。縛られたダリウスの前で剣を収める | `Night inside a noble's mansion hall lit by torches, medium shot, she stands before a bound kneeling man seen at the edge of the frame, slowly sliding her sword back into the scabbard, looking down with a hard, restrained, sorrowful expression, red ponytail swaying.` |
| ev_eris_wedding | 後日談・エリス（結婚）。村の道場の朝（慰霊の石はロアにあり別の場所なので描かない。遠景にロアの城壁跡だけ） | `Clear morning in front of a small village sword dojo with a wooden training yard, wide shot, she grins with her wooden sword on her shoulder and holds out a hand toward the viewer, the distant silhouette of a ruined city wall on the horizon, warm sunlight, confident and tender smile.` |

### イベント絵（アリエル専用。2026-12-17 追加）

アリエルの一枚絵が告白の1枚（`ariel`）だけだったため、ユーザー承認のうえで3枚を追加。置き場所は `assets/events/<ID>.png`、16:9、全年齢向け。場面は本作用の書き下ろし。
プロンプトは「イベント絵の共通スタイル」→ アリエルの外見文（ariel。**細剣は場面の指定にあるときだけ持たせる**）→ 下の場面文、の順に並べる。ルーデウスは後ろ姿か画面端。
優先順：ev_ariel_confide → ev_ariel_nap → ev_ariel_chapel。

| ID | 場面（台本の場所） | 場面文 |
|---|---|---|
| ev_ariel_confide | 第8章の幕間「王女の弱音」（script-ch6-8.md）。消えかけた焚き火のそばで、地図を膝に弱音をこぼす | `Late night beside a dying campfire at the edge of a refugee camp, medium shot, she sits alone on a log with a large hand-drawn map spread across her knees, her fingertips pressing the map so hard they turn pale, her usual composed smile gone, eyes lowered with quiet fear and grief, faint embers drifting, a young man standing at the edge of the frame seen from behind.` |
| ev_ariel_nap | ふたりの時間・アリエル・2「王女の休日」（script-romance.md）。草の上の昼寝 | `Bright lazy afternoon on a wide green grassland under drifting white clouds, wide shot from slightly above, she lies on the grass asleep with her head resting lightly on the shoulder of a young man seen only partly at the edge of the frame, her gown spread on the grass, a folded paper schedule slipping from her hand, peaceful unguarded sleeping face with a faint smile.` |
| ev_ariel_chapel | 第4章の開幕（script-ch3-5.md）。崩れた礼拝堂で一行を迎える初対面 | `Soft afternoon light through a faded broken stained-glass window in a half-ruined stone chapel, medium-wide shot, she stands poised beneath the window with hands folded, greeting the viewer with a gracious but appraising smile, as if measuring their worth, a hooded slender guard with a strand of white hair and a young knight standing behind her in the shadows, dust motes in the light.` |

### イベント絵（ロキシー・サラ・リニア・プルセナ専用。2026-12-17 追加）

4人の一枚絵が告白の1枚（`roxy`・`sara`・`linia`・`pursena`）だけだったため、「ふたりの時間」の3本目（第9章のクリア後、決戦前夜の場面）の見せ場に各1枚を追加。置き場所は `assets/events/<ID>.png`、16:9、全年齢向け。場面は本作用の書き下ろし。
プロンプトは「イベント絵の共通スタイル」→ そのキャラの外見文（roxy／sara／linia／pursena。**杖・弓などの武器は場面の指定にあるときだけ持たせる**。獣族の2人はもともと武器なし）→ 下の場面文、の順に並べる。ルーデウスは後ろ姿か画面端。
台本（`design/script-romance.md`）には `一枚絵：` の行を入れ済み。どれも場面の終わりまで出る。
優先順：ev_roxy_date3 → ev_sara_date3 → ev_linia_date3 → ev_pursena_date3。

| ID | 場面（台本の場所） | 場面文 |
|---|---|---|
| ev_roxy_date3 | ふたりの時間・ロキシー・3「百年分の時間割」。夜の教室の天幕、百年先まで欄のある時間割の板に「始業。二人で」と書く | `Night inside a lantern-lit canvas classroom tent, medium shot, a very wide wooden board covered with a long grid of chalk-drawn columns stretching off into the distance, the far right columns left blank with faint smudges of erased chalk, she stands on tiptoe writing small words in the very first top-left box with a stub of white chalk, her large pointed hat set aside on a desk, glancing back over her shoulder at the viewer with teary eyes and a soft, shy, happy smile, a young man standing at the edge of the frame seen from behind.` |
| ev_sara_date3 | ふたりの時間・サラ・3「一日だけの名前」。焚き火の前で、冒険者の札の「知らせを送る先」の欄に名前を書いた直後 | `Night in front of a tent with a small campfire, medium shot, her neatly laid-out travel gear arranged on a blanket on the ground (quiver, whetstone, flint, rolled blanket, dried meat), she sits on her heels holding up a small worn wooden tag on a cord with freshly written charcoal letters, one corner of her mouth pulled into an embarrassed frown while her cheeks blush, eyes sliding sideways toward the viewer, a young man sitting at the edge of the frame seen from behind, warm firelight.` |
| ev_linia_date3 | ふたりの時間・リニア・3「行きと帰りの荷車」。夜の荷車の荷台で、商いの道の計画書に一行書き足す | `Night on the open bed of a wooden cart in the refugee camp, medium shot lit by a hanging lantern, a large hand-drawn trade-route map spread across the cart boards with thin ink lines running east to a big forest mark, she kneels on the cart writing a small note in the corner of the map with a quill, her cat tail curled shyly, ears tilted back, glancing up at the viewer with a bashful, sincere smile and a light blush, red scarf loose, a young man leaning on the side of the cart at the edge of the frame seen from behind.` |
| ev_pursena_date3 | ふたりの時間・プルセナ・3「群れの数え方」。焚き火を囲む小石の輪、平たい石を手に遠吠えの約束 | `Night beside a campfire, medium shot from slightly above, a ring of small pebbles of many shapes laid neatly around the fire, one gap left empty in the ring next to the place where a flat smooth stone belonged, she sits cross-legged holding the flat stone in both cupped hands close to her chest, ears perked forward, tail curled around her, looking at the viewer with a quiet, earnest, gentle smile, firelight on her face, a young man's hand reaching in from the edge of the frame.` |

### イベント絵（キャンプの日々の余談。2026-12-17 追加）

「キャンプの日々」（`design/script-camp.md`）の余談のうち、絵になる3場面。置き場所は `assets/events/<ID>.png`、16:9、全年齢向け。場面は本作用の書き下ろし。
プロンプトは「イベント絵の共通スタイル」→ 出てくる人物の外見文（下の表の「外見文」の列。仲間は「キャラ別」の文をそのまま、トトは下の文）→ 場面文、の順に並べる。**武器は場面の指定にあるときだけ**。ルーデウスは後ろ姿か画面端（出さなくてもよい）。
トトの外見文（立ち絵の発注文 `design/review-board/q14-toto-delivery.md` から）：
```
An ordinary human refugee boy about 10 years old with age-appropriate child proportions, short slightly tousled chestnut-brown hair, lively curious brown eyes, wearing a modest slightly worn earth-toned linen tunic with simple stitching and a small scarf.
```
台本には `一枚絵：` の行を入れ済み（終わる位置には `背景：` を入れてある）。
優先順：ev_camp_farewell → ev_camp_firstsnow → ev_camp_namestone。

| ID | 場面（台本の場所） | 外見文 | 場面文 |
|---|---|---|---|
| ev_camp_farewell | 日々・36「見送りの練習」（第9章のクリア後）。ルイジェルドが膝をつき、棒の槍を持つトトと目の高さを合わせる | ruijerd ＋ トト | `Winter sunset at the edge of the refugee camp beside a wooden palisade, light snow on the ground, medium shot, the tall warrior kneels on one knee in the snow so his eyes are level with the small boy, one large hand resting on the boy's shoulder, his white three-pronged spear planted upright in the snow behind him, the boy grips a short whittled wooden stick like a spear with both hands, eyes red from holding back tears but chin raised bravely, the warrior's face stern yet unmistakably gentle, long orange evening light and blue shadows, a red-haired young woman watching from a few steps away at the edge of the frame.` |
| ev_camp_firstsnow | 日々・35「初雪」（第8章のクリア後）。初雪の朝、雪だるまの額に赤い木の実 | pursena ＋ linia ＋ トト | `Bright morning after the first snowfall in a refugee camp of canvas tents, wide shot, the dog beastwoman crouches beside a lumpy snowman with charcoal eyes, tail wagging and snow on her ears, while the small boy stands on tiptoe pressing a single red berry into the middle of the snowman's forehead, in the background the cat beastwoman peeks out of a tent entrance wrapped head to toe in a thick blanket with only her face and her tail sticking out, grumpy and shivering, soft falling snowflakes, cheerful comedic mood.` |
| ev_camp_namestone | 日々・32「名を刻む石」（第7章のクリア後）。夕方の丘の石碑、まだ何も彫られていない下のほうを指でなぞる | sylphiette ＋ ruijerd | `Autumn sunset on a low hill above a refugee camp, medium-wide shot, a tall plain standing stone covered with many small carved names, she crouches at its foot tracing the blank uncarved space near the bottom with her fingertips, a quiet tender expression, short white hair stirred by the wind, a little apart the tall warrior stands with eyes closed in silent prayer, his spear planted upright beside him, a short line of camp people waiting at a distance with heads bowed, warm melancholic golden light and long shadows, fallen leaves.` |

### イベント絵（個別の章。2026-12-19 追加）

キャンプの「練習・仲間の章」で遊べる個人戦（`design/script-personal.md`、`src/chapters/personal.ts`）の終幕の見せ場。置き場所は `assets/events/<ID>.png`、16:9、全年齢向け。場面は本作用の書き下ろし。
プロンプトは「イベント絵の共通スタイル」→ 出てくる人物の外見文（「キャラ別」の文をそのまま。**武器は場面の指定にあるときだけ**）→ 下の場面文、の順に並べる。ルーデウスは後ろ姿か画面端。
台本には `一枚絵：` の行を入れ済み（絵が届くまでは立ち絵のまま進む）。どれも場面の終わりまで出る。
優先順：ev_personal_eris_trial → ev_personal_sylphie_shrine → ev_personal_zanoba_figure。

| ID | 場面（台本の場所） | 外見文 | 場面文 |
|---|---|---|---|
| ev_personal_eris_trial | 個別・エリス・終幕「剣の試練」。夕方のキャンプで、ギレーヌが赤い鞘の剣を手渡す | eris ＋ ghislaine | `Sunset at the edge of a refugee camp of canvas tents, medium shot, the tall dark-skinned beastwoman swordmaster holds out an old sword in a freshly lacquered crimson scabbard with both hands, the red-haired young swordswoman receives it with both hands, cheeks slightly flushed, a rare honest grateful smile, the older woman's ears relaxed and her stern face softened, long warm orange light and long shadows, a young man watching from the edge of the frame seen from behind.` |
| ev_personal_sylphie_shrine | 個別・シルフィエット・終幕「風の祠」。風が戻った森の祠の前で、翠の耳飾りを付けて見せる | sylphiette | `Late afternoon in a deep green forest clearing before a small moss-covered stone shrine, medium shot, a soft breeze flowing out of the shrine stirs fallen leaves and her short white hair, she has just put on a small earring with a green stone and tucks her hair behind her ear to show it, glancing at the viewer with a shy, hopeful smile and a light blush, dappled golden sunlight through the canopy, gentle magical motes of wind.` |
| ev_personal_zanoba_figure | 個別・ザノバ・終幕「人形泥棒」。盗賊のねぐらの奥で、取り返した剣士の像を高々と掲げる | zanoba | `Dim interior of a cluttered thieves' hideout with a large hole smashed through a wooden wall letting in evening light, medium shot, the large broad-shouldered prince in round glasses kneels and lifts a small hand-carved clay figurine of a swordsman high above his head with both hands like a holy relic, tears of joy and a huge ecstatic grin, dust and splinters floating in the light beams, a few tied-up bandits slumped in the background looking bewildered, a young man at the edge of the frame face-palming, comedic warm mood.` |

