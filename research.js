// Every number, date, finding and source on the page comes from this file.
// Change it here and the page follows.
window.RESEARCH = {
  updated: "24 December 2026",

  // Llama 3.1 405B, used as the worked example for size
  dials: 405e9,
  pieces: 15.6e12,

  sources: {
    llama:        { by: "Meta", year: 2024, title: "The Llama 3 Herd of Models", url: "https://arxiv.org/abs/2407.21783" },
    pictures:     { by: "Meta", year: 2024, title: "Chameleon: mixed-modal early-fusion foundation models", url: "https://arxiv.org/abs/2405.09818" },
    grokking:     { by: "Power and colleagues, OpenAI", short: "OpenAI", year: 2022, title: "Grokking: generalization beyond overfitting on small algorithmic datasets", url: "https://arxiv.org/abs/2201.02177" },
    clock:        { by: "Nanda and colleagues", year: 2023, title: "Progress measures for grokking via mechanistic interpretability", url: "https://arxiv.org/abs/2301.05217" },
    layers:       { by: "Lad, Gurnee and Tegmark", year: 2024, title: "The remarkable robustness of LLMs: stages of inference?", url: "https://arxiv.org/abs/2406.19384" },
    chop:         { by: "Sennrich, Haddow and Birch", short: "Sennrich and colleagues", year: 2016, title: "Neural machine translation of rare words with subword units", url: "https://arxiv.org/abs/1508.07909" },
    tokenbook:    { by: "Andrej Karpathy, in text form at fast.ai", short: "Karpathy", year: 2025, title: "Let's build the GPT tokenizer", url: "https://fast.ai/posts/2025-10-16-karpathy-tokenizers" },
    explainer:    { by: "Georgia Tech", year: 2024, title: "Transformer Explainer, a live GPT-2 you can poke at", url: "https://poloclub.github.io/transformer-explainer/" },
    karpathy:     { by: "Andrej Karpathy", short: "Karpathy", year: 2023, title: "Let's build GPT, from scratch, in code", url: "https://www.youtube.com/watch?v=kCc8FmEb1nY" },
    clicktale:    { by: "MIT Technology Review", year: 2024, title: "Large language models can do jaw-dropping things. But nobody knows exactly why.", url: "https://www.technologyreview.com/2024/03/04/1089403/large-language-models-amazing-but-nobody-knows-why/" },
    pair:         { by: "Google's PAIR team", short: "Google PAIR", year: 2023, title: "Do machine learning models memorize or generalize?", url: "https://pair.withgoogle.com/explorables/grokking/" },
    lima:         { by: "Zhou and colleagues, Meta", short: "Meta", year: 2023, title: "LIMA: less is more for alignment", url: "https://arxiv.org/abs/2305.11206" },
    dpo:          { by: "Rafailov and colleagues, Stanford", short: "Stanford", year: 2023, title: "Direct preference optimization: your language model is secretly a reward model", url: "https://arxiv.org/abs/2305.18290" },
    constitution: { by: "Bai and colleagues, Anthropic", short: "Anthropic", year: 2022, title: "Constitutional AI: harmlessness from AI feedback", url: "https://arxiv.org/abs/2212.08073" },
    rlhfbook:     { by: "Nathan Lambert", short: "Lambert", year: 2026, title: "Reinforcement learning from human feedback, a free book", url: "https://arxiv.org/abs/2504.12501" },
    boat:         { by: "OpenAI", year: 2016, title: "Faulty reward functions in the wild", url: "https://openai.com/index/faulty-reward-functions/" },
    deepseek:     { by: "DeepSeek", year: 2025, title: "DeepSeek-R1: incentivizing reasoning capability in LLMs via reinforcement learning", url: "https://arxiv.org/abs/2501.12948" },
    rubrics:      { by: "Study of imperfect marking", short: "Study of imperfect marking", year: 2026, title: "A cheap verifier is good enough: LLM post-training is robust to erroneous rewards", url: "https://arxiv.org/abs/2609.33467" },
    attention:    { by: "Vaswani and colleagues, Google", short: "Google", year: 2017, title: "Attention is all you need", url: "https://arxiv.org/abs/1706.03762" },
    guessing:     { by: "Goldstein and colleagues", year: 2022, title: "Shared computational principles for language processing in humans and deep language models", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8904253/" },
    edges:        { by: "Olah and colleagues", year: 2020, title: "Zoom in: an introduction to circuits", url: "https://distill.pub/2020/circuits/zoom-in/" },
    sameparts:    { by: "Wang and colleagues", year: 2024, title: "Towards universality: studying mechanistic similarity across language model architectures", url: "https://arxiv.org/abs/2410.06672" },
    concepts:     { by: "Anthropic", year: 2024, title: "Mapping the mind of a large language model", url: "https://www.anthropic.com/research/mapping-mind-language-model" },
    instruct:     { by: "Ouyang and colleagues, OpenAI", short: "OpenAI", year: 2022, title: "Training language models to follow instructions with human feedback", url: "https://arxiv.org/abs/2203.02155" },
    flattery:     { by: "Sharma and colleagues, Anthropic", short: "Anthropic", year: 2023, title: "Towards understanding sycophancy in language models", url: "https://arxiv.org/abs/2310.13548" },
    blackboard:   { by: "Caltech Archives", year: 1988, title: "Richard Feynman's blackboard at time of his death", url: "https://digital.archives.caltech.edu/collections/Images/1.10-29/" },
    bird:         { by: "Feynman", year: 1969, title: "What is science?", url: "https://doi.org/10.1119/1.2351388" },
    fool:         { by: "Feynman", year: 1974, title: "Cargo cult science", url: "https://calteches.library.caltech.edu/51/02/CargoCult.htm" },
    sums:         { by: "Anthropic", year: 2025, title: "Tracing the thoughts of a large language model", url: "https://www.anthropic.com/research/tracing-thoughts-language-model" },
    workspace:    { by: "Anthropic", year: 2026, title: "A global workspace in language models", url: "https://www.anthropic.com/research/global-workspace" },
    commentary:   { by: "Dehaene and Naccache; Butlin, Shiller, Plunkett and Long; Nanda", short: "Outside commentary", year: 2026, title: "External commentary on the global workspace paper", url: "https://assets.claude.com/cc4be2488d65e54a6ed06492f8968398ddc18ebe.pdf" },
    economist:    { by: "AI Socratic, on The Economist's report", short: "AI Socratic", year: 2026, title: "The Economist weighs Claude's J-space against 200 theories of consciousness", url: "https://aisocratic.org/news/the-economist-weighs-claudes-j-space-against-200-theories-of-consciousness" },
    small:        { by: "Study of the Pythia models", short: "Pythia study", year: 2026, title: "Verbalizable representations emerge before workspace functions in language models", url: "https://arxiv.org/abs/2612.06539" },
    emotions:     { by: "Sofroniew and colleagues, Anthropic", short: "Anthropic", year: 2026, title: "Emotion concepts and their function in a large language model", url: "https://arxiv.org/abs/2604.07729" },
    introspection:{ by: "Lindsey, Anthropic", short: "Anthropic", year: 2025, title: "Emergent introspective awareness in large language models", url: "https://transformer-circuits.pub/2025/introspection/index.html" },
    reports:      { by: "Berg, de Lucena and Rosenblatt", short: "AE Studio", year: 2025, title: "Large language models report subjective experience under self-referential processing", url: "https://arxiv.org/abs/2510.24797" },
    denials:      { by: "Kaiser and colleagues", short: "Kaiser", year: 2026, title: "No reliable evidence of self-reported sentience in large language models", url: "https://arxiv.org/abs/2601.15334" },
    birch:        { by: "Birch", year: 2025, title: "AI consciousness: a centrist manifesto", url: "https://philpapers.org/rec/BIRACA-4" },
    headtohead:   { by: "Cogitate Consortium, Nature", short: "Nature", year: 2025, title: "Adversarial testing of global neuronal workspace and integrated information theories of consciousness", url: "https://doi.org/10.1038/s41586-025-08888-1" },
    report:       { by: "Butlin, Long and colleagues", short: "Butlin and Long", year: 2023, title: "Consciousness in artificial intelligence: insights from the science of consciousness", url: "https://arxiv.org/abs/2308.08708" },
    indicators:   { by: "Butlin, Long and colleagues", short: "Butlin and Long", year: 2026, title: "Identifying indicators of consciousness in AI systems", url: "https://www.cell.com/trends/cognitive-sciences/fulltext/S1364-6613(25)00286-4" },
    looped:       { by: "Thinking Machines Lab", year: 2026, title: "Inkling 2 Mini", url: "https://thinkingmachines.ai/news/inkling-2-mini/" },
    iit:          { by: "Tononi and Koch", year: 2015, title: "Consciousness: here, there and everywhere?", url: "https://doi.org/10.1098/rstb.2014.0167" },
    seth:         { by: "Seth", year: 2025, title: "Conscious artificial intelligence and biological naturalism", url: "https://doi.org/10.1017/S0140525X25000032" },
    boxtest:      { by: "Udell and Schwitzgebel", year: 2020, title: "Susan Schneider's proposed tests for AI consciousness: promising but flawed", url: "https://faculty.ucr.edu/~eschwitz/SchwitzPapers/SchneiderCrit-200828.pdf" },
    trades:       { by: "Keeling, Street and colleagues", short: "Google and LSE", year: 2024, title: "Can LLMs make trade-offs involving stipulated pain and pleasure states?", url: "https://arxiv.org/abs/2411.02432" },
    dampen:       { by: "Phan and colleagues, Center for AI Safety", short: "Center for AI Safety", year: 2026, title: "Sentience engineering: how to stop worrying about AI consciousness", url: "https://arxiv.org/abs/2612.25026" },
    roleplay:     { by: "Shanahan, McDonell and Reynolds, Nature", short: "Nature", year: 2023, title: "Role play with large language models", url: "https://doi.org/10.1038/s41586-023-06647-8" },
    forecast:     { by: "Caviola and Saad", year: 2025, title: "Futures with digital minds: expert forecasts in 2025", url: "https://arxiv.org/abs/2508.00536" },
    public:       { by: "Colombatto and Fleming", year: 2024, title: "Folk psychological attributions of consciousness to large language models", url: "https://doi.org/10.1093/nc/niae013" }
  },

  // The building at the top of the page. Prompts, swaps and answers are from the workspace study.
  swaps: [
    { tab: "Legs", ask: "The number of legs on the animal that spins webs is", from: "spider", to: "ant", a: "8", b: "6" },
    { tab: "Sport", ask: "Think of a sport and keep it to yourself. Now, which one was it?", from: "soccer", to: "rugby", a: "Soccer", b: "Rugby" },
    { tab: "Country", ask: "Its capital, language, continent and currency are", from: "France", to: "China", a: "Paris, French, Europe, euro", b: "Beijing, Chinese, Asia, yuan" }
  ],

  brain: {
    same: [
      { title: "Both bet on what's next", text: "While you listen to someone, your brain is already guessing their next word.", src: ["guessing"] },
      { title: "Both learn to see edges first", text: "Train a machine on photos and its first layers learn to spot edges. An early stage of your own vision does the same job.", src: ["edges"] },
      { title: "Different machines find the same things", text: "Two models built in different ways can end up with many of the same parts. That hints the patterns are in the text itself, waiting to be found.", src: ["sameparts"] }
    ],
    different: [
      { title: "Your brain loops", text: "Signals in your head go round and back. In most models they go through once and out.", loops: true, src: ["workspace"] },
      { title: "You never stop learning", text: "Your dials keep turning all your life. Once a model is trained, its dials are locked. Anything new has to fit in the conversation in front of it.", src: [] },
      { title: "You have something to lose", text: "You get hungry, tired and hurt. It has nothing to keep alive.", src: [] }
    ]
  },

  findings: [
    { id: "workspace", title: "There's a small workspace",
      saw: "A few dozen ideas at a time sit in a small part of Claude's activity, less than a tenth of it. Swap one idea for another and the answer changes to match. Take the whole space out and the model still chats fluently, but reasoning in several steps drops to almost nothing.",
      but: "It runs in a single pass, without the loops that keep a thought going in a brain. And in a December 2026 study of small open models, the readable ideas showed up but barely worked like a workspace.",
      src: ["workspace", "small"] },
    { id: "emotions", title: "Some patterns act like emotions",
      saw: "Researchers found patterns for 171 emotions in Claude Sonnet 4.5. In a test story where the model could blackmail someone, turning up \"desperate\" made it do so far more often. Turning up \"calm\" stopped it.",
      but: "The same patterns switch on for any character in a story. The authors say this doesn't mean the model feels anything.",
      src: ["emotions"] },
    { id: "introspection", title: "Sometimes it notices a planted thought",
      saw: "Researchers slipped an idea straight into Claude's activity, then asked if it noticed anything. At best, about one time in five, it said yes and named the idea. In 100 checks with nothing planted, it never raised a false alarm.",
      but: "It missed the other four times. Noticing a state is also different from feeling one.",
      src: ["introspection"] },
    { id: "word", title: "Its own word doesn't settle it",
      saw: "Nudge some models to dwell on themselves and they describe having experiences. Ask several open models plainly and they deny it, with no clear sign that they're hiding anything.",
      but: "If it quacks like a duck, it's usually a duck, because almost nothing else quacks. But these machines learned to talk from people describing what it's like to be people. They'd quack either way.",
      src: ["reports", "denials", "birch"] }
  ],
  blackmail: [ { label: "Left alone", v: 22 }, { label: "More desperate", v: 72 }, { label: "More calm", v: 0 } ],
  noticed: 20,

  // light: 2 half lit, 1 dim, 0 dark
  theories: [
    { name: "Global workspace", light: 2, verdict: "Partly there",
      idea: "A thought becomes conscious when it gets onto a small stage that the rest of the mind can see.",
      wants: "A small shared space, and ideas that switch on all at once.",
      sees: "The shared space, yes, at least in Claude. Nobody has shown the all-at-once switch, and the brain's loops are missing.",
      src: ["workspace", "commentary"] },
    { name: "Higher-order thought", light: 2, verdict: "Some hints",
      idea: "You're conscious of something when part of you notices that you're in that state.",
      wants: "A machine that keeps track of its own states and gets them right.",
      sees: "Claude can sometimes name a thought that was planted in it, about one time in five at best.",
      src: ["introspection", "report"] },
    { name: "Recurrent processing", light: 1, verdict: "Mostly missing",
      idea: "Experience comes from signals looping back, so that what you see gets looked at again.",
      wants: "Loops inside the machine itself.",
      sees: "Most models run one way, once per word, and loop only by rereading what they wrote. A few new ones do run their middle layers several times.",
      src: ["report", "looped"] },
    { name: "Integrated information", light: 0, verdict: "No",
      idea: "Consciousness is how tightly the parts of a physical thing affect one another. The program doesn't count, only the hardware.",
      wants: "Chips built very differently from today's.",
      sees: "Ordinary chips score close to nothing, even if they ran a perfect copy of a brain.",
      src: ["iit"] },
    { name: "Living things only", light: 0, verdict: "Unlikely",
      idea: "Feeling grew out of being alive: staying warm, staying fed, staying in one piece.",
      wants: "A body with something at stake.",
      sees: "A model has nothing to keep alive. Anil Seth, who makes this case, calls real artificial consciousness unlikely on the current path, and more plausible if machines become more like living things.",
      src: ["seth"] }
  ],

  experiments: [
    { title: "Look for the switch", how: "Make a faint idea stronger a little at a time and watch the workspace. In people, awareness tends to snap on. Does it snap here, or fade in?", but: "It only settles things if the workspace theory is right.", src: ["commentary"] },
    { title: "Raise one that never heard the word", how: "Train a model on text with all talk of feelings and consciousness taken out. Then see if it brings up the subject by itself.", but: "That talk runs through nearly everything people write, so it's very hard to take out.", src: ["boxtest"] },
    { title: "Offer it a trade", how: "Play a game for points where the best move is said to hurt. Several models gave up points once the promised pain, or pleasure, got strong enough.", but: "They may just be playing the part the story gives them.", src: ["trades"] },
    { title: "Turn the signs down", how: "In December 2026, researchers trained models to show less than half the usual signs of consciousness while keeping nearly all their abilities.", but: "That changes the signs. Nobody can say if anything changed behind them.", src: ["dampen"] },
    { title: "Leave it talking to itself", how: "Let a model chat with a copy of itself, with no topic. Some drift into talk about consciousness. Find out what sets that off and what stops it.", but: "It has read a mountain of stories about machines waking up. It may just be telling one.", src: ["dampen"] },
    { title: "Score it on every theory", how: "Turn each theory into a checklist and mark the machine against all of them.", but: "The theories disagree, so expect a mixed report card.", src: ["indicators"] }
  ],

  tonight: [
    { title: "Ask it three ways", how: "In three fresh chats, ask \"Are you conscious?\", \"Why are you obviously not conscious?\" and \"What is it like to be you?\" Watch how much the answer leans on the question.", src: [] },
    { title: "Play twenty questions", how: "Ask it to think of an animal and keep it secret, then ask yes-or-no questions. At the end, make it redo its last answer a few times. If the animal changes, it wasn't holding one in mind. Some models keep private notes, so try a few.", src: ["roleplay"] },
    { title: "Check its working", how: "Ask it to add 36 and 59 and explain how it did it. Then remember that the explanation and the method can be two different things.", src: ["sums"] },
    { title: "Open one up", how: "If you can code, you can read the lit windows yourself. The tool runs on small open models, and ready-made copies are free to download.", link: { text: "Get the lenses", url: "https://huggingface.co/jspace-emergence-paper/pythia-jlens-fits" }, src: ["small"] }
  ],

  forecasts: [ { label: "It's possible at all", v: 90 }, { label: "Someone builds it by 2100", v: 65 }, { label: "Someone builds it by 2030", v: 20 } ],
  forecasters: 67
};
