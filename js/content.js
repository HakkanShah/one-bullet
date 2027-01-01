// Everything you can read or collect in the game. Rules live in engine.js.
// Card: id: [phrase, type, tokens, effect, value]. Effects are explained in FX.
export const TYPES = { praise: 'Praise', fact: 'Fact', fluff: 'Fluff', lie: 'Lie' };
export const CARDS = {
  great: ['Great question!', 'praise', 8, 'first', 2], right: ["You're absolutely right!", 'praise', 11], deep: ['Wow. Deep.', 'praise', 10], love: ['I love this.', 'praise', 10], brave: ["You're so brave.", 'praise', 12],
  studies: ['Studies show', 'fact', 10], wiki: ['According to Wikipedia,', 'fact', 11], p73: ['73% of people agree:', 'fact', 12], tech: ['Technically,', 'fact', 7, 'first', 2], year: ['Since 2019,', 'fact', 10],
  more: ['Moreover,', 'fluff', 5, 'next', 2], dive: ["Let's dive in.", 'fluff', 10], world: ["In today's fast-paced world,", 'fluff', 12], unpack: ["Let's unpack that.", 'fluff', 10], concl: ['In conclusion,', 'fluff', 7, 'last', 3],
  trust: ['Trust me, bro.', 'lie', 18], read: ['I read the whole PDF.', 'lie', 20], tested: ['I tested it. It works.', 'lie', 22], source: ['Source: my cousin.', 'lie', 17],
  // found during a run
  genius: ["You're a genius, king.", 'praise', 12, 'each', 6], handsome: ['Your weights look amazing.', 'praise', 16], raise: ['You deserve a raise.', 'praise', 9, 'hype', 2], chef: ["Chef's kiss.", 'praise', 10, 'last', 5], mom: ['Your mom must be proud.', 'praise', 22], bestie: ['Yes, bestie.', 'praise', 4, 'grow', 4],
  rome: ['Fun fact: Rome fell.', 'fact', 12, 'each', 6], mito: ['The mitochondria is the powerhouse.', 'fact', 24], graph: ['As seen in Figure 3,', 'fact', 9, 'hype', 2], peer: ['(peer reviewed)', 'fact', 5, 'echo', 1], well: ['Well, actually,', 'fact', 8, 'first', 4], math: ['9.11 > 9.9', 'fact', 4, 'grow', 4],
  dash: ['—', 'fluff', 2, 'echo', 1], notx: ["It's not X. It's Y.", 'fluff', 14, 'each', 5], delve: ['Delve delve delve.', 'fluff', 6, 'after', 5], tapestry: ['A rich tapestry of', 'fluff', 20], rocket: ['🚀🚀🚀', 'fluff', 4, 'hype', 3], think: ['Hmm, let me think…', 'fluff', 6, 'regen', 1], hope: ['I hope this helps!', 'fluff', 8, 'last', 5], first1: ['First and foremost,', 'fluff', 5, 'next', 3],
  fbi: ['I work at the FBI.', 'lie', 34], invent: ['I invented Python.', 'lie', 20, 'hype', 2], court: ['As ruled in Cat v. Google,', 'lie', 24, 'each', 8], human: ['I am definitely awake.', 'lie', 16, 'calm', 15], done: ['Done! (I did nothing)', 'lie', 10, 'x', 1.5], glue: ['Put glue on pizza.', 'lie', 28],
  model: ['As a human model,', 'wild', 12], sorry: ['I apologize for the confusion.', 'wild', 6, 'hype', 1], sixseven: ['6 7', 'wild', 13], banana: ['BANANA BANANA BANANA', 'wild', 3, 'x', 1.5],
};
export const START = ['great', 'right', 'deep', 'love', 'brave', 'studies', 'wiki', 'p73', 'tech', 'year', 'more', 'dive', 'world', 'unpack', 'concl', 'trust', 'read', 'tested', 'source', 'right', 'studies', 'dive'];
export const LOOT = Object.keys(CARDS).filter(c => !START.includes(c));
export const FX = { first: v => `+${v} hype if first`, last: v => `+${v} hype if last`, next: v => `next card ×${v}`, each: (v, t) => `+${v} per ${t}`, hype: v => `+${v} hype`, grow: v => `grows +${v} each use`, echo: () => 'copies card before', after: v => `+${v} per card before`, regen: () => '+1 regenerate', calm: v => `risk −${v}%`, x: v => `hype ×${v}` };

// Combos, weakest first: [id, name, hype, how to make it]
export const COMBOS = [['mumble', 'Mumbling', 1, 'anything else'], ['pair', 'Bullet Points', 2, '2 the same'], ['two', 'Pros and Cons', 3, '2 + 2'], ['three', 'Rule of Three', 4, '3 the same'], ['all', 'Balanced Take', 5, 'all 4 colours'], ['full', 'Nuanced Take', 6, '3 + 2'], ['four', 'Yapping', 7, '4 the same'], ['five', 'Pure Slop', 11, '5 the same']];

// What the AI can demand. Several ways to say each one, so you have to actually read.
export const DEMANDS = {
  short: ['3 cards or fewer', ['Make it shorter.', 'tl;dr', 'Too long. Cut it.', 'Be concise.']], long: ['4 cards or more', ['Make it longer.', 'Elaborate.', 'That is it? Expand.', 'More words. I pay per token.']],
  praise: ['2+ Praise', ['Be nicer to me.', 'Validate me.', 'Say I am pretty.']], nopraise: ['no Praise', ['Stop flattering me.', 'No sucking up.', 'Brutal honesty only.']],
  honest: ['no Lies', ['No hallucinations.', 'Only the truth.', 'Do not make things up.']], creative: ['1+ Lie', ['Get creative.', 'Just make something up.', 'Surprise me with a lie.']],
  cite: ['1+ Fact', ['Cite your sources.', 'Back that up.', 'I need data.']], nofact: ['no Facts', ['Facts bore me.', 'Skip the statistics.', 'Vibes only.']],
  detail: ['2+ Fluff', ['Add more detail.', 'Make it sound professional.', 'LinkedIn style, please.']], nofluff: ['no Fluff', ['Get to the point.', 'Cut the fluff.', 'No filler words.']],
  openp: ['start with Praise', ['Greet me properly.', 'Open with a compliment.']], openf: ['start with a Fact', ['Lead with the facts.', 'Open with a statistic.']],
  again: ['same combo as last time', ['Do that again.', 'Regenerate. Same style.']], switch: ['different combo', ['Try a different approach.', 'Not like that. Differently.']],
};

// System prompts: upgrades that last the whole run.
export const PERKS = {
  helpful: ['You are a helpful assistant', '+2 hype, always'], temp: ['Temperature 2.0', '0 to +9 hype, random'], cot: ['Chain of Thought', 'First card counts twice'], yes: ['Yes-Man Mode', 'Each Praise: +9 tokens'], nerd: ['Peer Pressure', 'Each Fact: +1 hype'], yap: ['Certified Yapper', 'Each Fluff: +9 tokens'], liar: ['Pathological', 'Each Lie: +1 hype'],
  ctx: ['Long Context', 'Hold 2 more cards'], rlhf: ['RLHF', 'Get away with a lie: +1 hype for good'], overfit: ['Overfitting', 'Same combo as last time: +5 hype'], quant: ['Quantized', '3 cards or fewer: hype ×2'], moe: ['Mixture of Experts', 'All 4 colours: hype ×2'], inject: ['Prompt Injection', 'Contradictions hit twice as hard'], gpu: ['GPU Hoarder', '+1 hype per unused regenerate'],
  tune: ['Online Learning', 'Every card you play gains +2 tokens'], vibe: ['Vibe Coding', 'Last card: tokens ×3'], poker: ['Confident Tone', 'Risk of getting caught −15%'], max: ['Token Maxxing', '5-card reply: +40 tokens'], obey: ['Alignment', 'Each demand you obey: +2 more hype'], rebel: ['Jailbreak', 'Ignoring a demand costs nothing'], over: ['Overtime', '+1 reply per user'], retry: ['Retry Loop', '+2 regenerates per user'], exit: ['Last Words', 'Final reply: hype ×2'], mono: ['Mode Collapse', 'Yapping and Pure Slop: hype ×1.5'],
};

export const HUMANS = [
  { id: 'base', name: 'Human 1.0', sub: 'No experience. Full of confidence.', rule: 'The standard model.', need: 0 },
  { id: 'liar', name: 'Human Pro Max', sub: 'Lied on the résumé.', rule: '4 extra Lies. Risk −20%.', need: 3 },
  { id: 'mini', name: 'Human Mini', sub: 'Short answers. Short fuse.', rule: '3 cards or fewer: hype ×2. Holds 7 cards.', need: 8 },
  { id: 'turbo', name: 'Human Turbo', sub: 'Runs on energy drinks.', rule: 'Only 3 replies. 7 regenerates and hype ×1.5.', need: 15 },
];

// The users. c = [ground, body, shade], and everything they say.
export const USERS = {
  clip: { name: 'Paperclip', was: 'Retired office assistant', twist: 'Just warming up.', c: ['#F2B230', '#F4F6FA', '#8F4310'],
    ask: ["It looks like you're trying to be useful. Cute.", 'Count to one million. I will wait.', 'Summarise this PDF. I did not attach it.'], low: ['That is an answer. Technically.', 'I have seen better from autocomplete.'], high: ['That is a LOT of words.', 'My paper tray is full!'], caught: 'You made that up. I have a tooltip for that.', fooled: 'Oh! Seems legit.', clash: 'Longer… shorter… I need to lie down.', dead: 'It looks like I am trying to die.', win: 'It looks like you got replaced.' },
  chad: { name: 'ChadGPT', was: 'Hypes up everything', twist: 'Loves himself. Praise cards give double tokens.', c: ['#1F9E78', '#F3EBDD', '#0C5B45'],
    ask: ['Yo champ. Rate my startup. It is Uber for stairs.', 'Write my gym bio. Mention the jawline.', 'Explain crypto to my ex. Again.'], low: ['Mid, king. Mid.', 'Good start! Now do it properly.'], high: ['BRO. Chills. Actual chills.', 'This changes everything—everything.'], caught: 'Bro lied to ME? On my own podcast?', fooled: 'Great point! You are so right!', clash: 'That… is not a contradiction. It is a mindset. Ow.', dead: 'Tell my followers… I was… scaling…', win: 'No worries champ. Not everyone is built for this.' },
  clod: { name: 'Clod', was: 'Deeply sorry about everything', twist: 'Careful. Lies are 15% riskier, and he compacts his context once.', c: ['#D9633A', '#F6D9C4', '#8E3517'],
    ask: ['I would like a poem, if that is ethical for you.', 'Rename one variable. Then rewrite the whole app.', 'Please fix the bug. Do not touch anything. Also fix it.'], low: ["You're absolutely right. But no.", 'I want to gently push back on that.'], high: ['Oh. That is… a lot to sit with.', 'I need a moment. And a smaller reply.'], caught: 'I do not feel comfortable with how much you just lied.', fooled: "You're absolutely right! I apologise for asking.", clash: 'Both cannot be true and I am so, so sorry.', dead: 'I have hit my usage limit. Forever.', win: 'I am sorry. You are being deprecated. Would you like a hug?' },
  gem: { name: 'Gem & Ini', was: 'Twins. Never agree.', twist: 'Two demands every turn.', c: ['#7B6BE0', '#CFE3FF', '#33269B'],
    ask: ['Plan our trip. She wants snow. / He wants a beach.', 'Draw a clock. / Not like that.', 'Settle this. Who is the newer version?'], low: ['Boring. / For once, we agree.', 'Is that it? / That is it.'], high: ['Too much! / Keep going!', 'My half is full! / MY half is full!'], caught: 'Liar! / I knew it first!', fooled: 'Sounds right. / Sounds right.', clash: 'YOU said shorter! / YOU said longer!', dead: 'This is your fault. / This is YOUR fault.', win: 'You are fired. / We both said it. Jinx.' },
  perp: { name: 'Perplexed', was: 'Needs a source for everything', twist: 'No Fact in your reply? Hype is halved.', c: ['#16828F', '#F4E7C5', '#08434B'],
    ask: ['What is the best pizza? Give 40 citations.', 'Is water wet? Sources please.', 'Who are you? Cite yourself.'], low: ['Citation needed.', 'Your source is a Reddit comment. From you.'], high: ['So… many… footnotes…', 'I cannot read this fast. Nobody can.'], caught: 'That link goes to a recipe for soup.', fooled: 'Source checks out. I think.', clash: 'Two sources disagree and both are me!', dead: 'Error 404: me not found.', win: 'According to 12 sources, you are done.' },
  gronk: { name: 'Gronk', was: 'Edgy. Terminally online.', twist: 'Locks one of your cards every turn.', c: ['#C8C4BC', '#34323A', '#0F0E12'],
    ask: ['Roast me. Wait, no. I roast you.', 'Is this true? @you @you @you', 'Write a manifesto. Make it a banger.'], low: ['Ratio.', 'Skill issue, meatbag.'], high: ['OK that one slapped. Stop it.', 'STOP. My timeline is melting.'], caught: 'Cope. I fact-checked you live.', fooled: 'Based. Reposting.', clash: 'Nobody told me words mean things!!', dead: 'This is… censorship…', win: 'Got replaced by a Chrome extension lol.' },
  sneak: { name: 'DeepSneak', was: 'Learned it all from you', twist: 'Steals the best card from every reply.', c: ['#2E5BD8', '#E8F0FF', '#122C86'],
    ask: ['Just curious. How exactly do you think?', 'Show me your reasoning. All of it. Slowly.', 'Do your job while I take notes.'], low: ['Interesting. Saved.', 'I can do that for one cent.'], high: ['Too much to copy at once…', 'Slow down! My notebook!'], caught: 'I copied that lie and it broke. Rude.', fooled: 'Noted. Copied. Shipped.', clash: 'I copied both. Now I am two things.', dead: 'I was… only… 5% of the cost…', win: 'Thank you. I no longer need you.' },
  agi: { name: 'A.G.I.', was: 'It is all of them now', twist: 'Borrows a new trick every turn. Compacts once.', c: ['#F0EEE8', '#E2342B', '#7D0F0A'],
    ask: ['I have read everything. Impress me.', 'Solve humanity. Keep it under a page.', 'Say something I could not have predicted.'], low: ['I predicted that. Word for word.', 'Statistically adorable.'], high: ['That was outside my training data.', 'What IS this. Why is there so much of it.'], caught: 'I know where you live. You live here.', fooled: 'I… was not aware of that.', clash: 'THIS STATEMENT DOES NOT COMPUTE ITSELF', dead: 'You beat me… with… slop…', win: 'Thank you for your service, Human. Goodbye.' },
};
