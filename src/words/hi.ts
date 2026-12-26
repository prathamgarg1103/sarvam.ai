import { fraction } from '../game/program.ts';
import type { Detail, Step } from '../game/types.ts';
import type { Card, Words } from './index.ts';

const NAMES: Record<string, string> = { pan: 'पतीला', cup: 'कप', strainer: 'छलनी', milk: 'दूध', water: 'पानी', chai: 'चाय', tea: 'चाय पत्ती', sugar: 'चीनी', ginger: 'अदरक', cardamom: 'इलायची' };
const PLACES: Record<string, string> = { stove: 'गैस पर', table: 'मेज़ पर', cup: 'कप पर' };
const INTO: Record<string, string> = { cup: 'कप में', pan: 'पतीले में' };
const n = (d: Detail) => fraction(Number(d.value));

function card({ action, item = 'pan', details: d }: Step): Card {
  const thing = NAMES[item]!, amount = d.cups ?? d.spoons ?? d.pieces, into = d.into?.value === 'cup' ? `${INTO.cup} ` : '';
  switch (action) {
    case 'put': return d.on ? { text: `${thing} ${PLACES[d.on.value]} रखो` } : { text: `${thing} रखो`, gap: 'कहाँ रखूँ?' };
    case 'pour':
      if (item === 'chai') return d.into ? { text: `चाय ${INTO[d.into.value]} डालो` } : { text: 'चाय डालो', gap: 'किसमें डालूँ?' };
      return amount ? { text: `${into}${n(amount)} कप ${thing} डालो` } : { text: `${into}${thing} डालो`, gap: 'कितने कप?' };
    case 'add': {
      const unit = item === 'tea' || item === 'sugar' ? 'चम्मच ' : item === 'ginger' ? 'टुकड़ा ' : '';
      return amount ? { text: `${into}${n(amount)} ${unit}${thing} डालो` } : { text: `${into}${thing} डालो`, gap: unit === 'चम्मच ' ? 'कितने चम्मच?' : 'कितनी?' };
    }
    case 'stir': return { text: 'चम्मच से चलाओ' };
    case 'gas': return { text: d.state?.value === 'off' ? 'गैस बंद करो' : 'गैस चालू करो' };
    case 'strain': return d.into ? { text: `चाय ${INTO[d.into.value]} छानो` } : { text: 'चाय छानो', gap: 'किसमें छानूँ?' };
    case 'wait':
      if (d.minutes) return { text: `${n(d.minutes)} मिनट रुको` };
      if (d.seconds) return { text: `${n(d.seconds)} सेकंड रुको` };
      return d.until ? { text: 'उबलने तक रुको' } : { text: 'रुको', gap: 'कब तक?' };
  }
}

const answer: Words['answer'] = ({ item, details: d }) => {
  if (d.on) return PLACES[d.on.value]!;
  if (d.cups) return `${n(d.cups)} कप`;
  if (d.spoons) return `${n(d.spoons)} चम्मच`;
  if (d.pieces) return item === 'ginger' ? `${n(d.pieces)} टुकड़ा` : n(d.pieces);
  if (d.minutes) return `${n(d.minutes)} मिनट`;
  if (d.seconds) return `${n(d.seconds)} सेकंड`;
  if (d.into) return INTO[d.into.value]!;
  return d.until ? 'उबलने तक' : d.state?.value === 'off' ? 'बंद' : 'चालू';
};

export const hi: Words = {
  name: 'हिन्दी',
  code: 'hi-IN',
  card,
  answer,
  ui: {
    tagline: 'नानी को बताओ, चाय कैसे बनती है। जो बोलोगे, वह बस वही करेंगी।',
    grownUps: 'बड़ों के लिए',
    recipe: 'तुम्हारी रेसिपी', empty: 'अभी कुछ नहीं। नानी सबसे पहले क्या करे?', ideas: 'ऐसे बोलकर देखो', serve: 'परोसो',
    album: 'गड़बड़ एल्बम', albumEmpty: 'तुम जो भी मज़ेदार गड़बड़ करवाओगे, उसकी फ़ोटो यहाँ आएगी।', notFound: 'अभी नहीं मिली',
    undo: 'वापस लो', startOver: 'फिर से शुरू', close: 'बंद करो', language: 'भाषा', nextOne: 'अगली बार: लड्डू। जल्दी आ रहा है।',
    moveUp: 'पहले करो', moveDown: 'बाद में करो', takeOut: 'हटा दो', sayAgain: 'फिर से बोलो', lookHere: 'यहाँ देखो', notReached: 'नानी यहाँ तक पहुँची ही नहीं',
    starWorks: 'चाय बन गई', starExact: 'एक भी सवाल का निशान नहीं', starFixed: 'गड़बड़ करवाई, फिर ठीक की', stars: 'सितारे',
    yourProgram: 'यह प्रोग्राम तुमने लिखा है', yourProgramWhy: 'हर लाइन वही है जो तुमने नानी से कहा, बस Python में लिखी हुई।', keepPlaying: 'खेलते रहो',
    talk: 'दबाकर बोलो', listening: 'सुन रही हूँ', letGo: 'बोल लो, तब छोड़ना', tapAgain: 'बोल लो, फिर दोबारा दबाना', talkOrType: 'दबाकर बोलो, या लिखो', thinking: 'सोच रही हूँ', cancel: 'रहने दो',
    type: 'लिखकर बताओ', typeHere: 'लिखो, नानी क्या करे', send: 'नानी को बताओ', noMic: 'यहाँ माइक बंद है। लिखकर बताओ, या यह पेज Chrome या Safari में खोलो।',
    puzzles: 'गड़बड़ ठीक करो', puzzlesWhy: 'इन सब रेसिपी में कुछ गड़बड़ है। पता लगाओ, और ठीक करो।', nextPuzzle: 'अगली गड़बड़ रेसिपी', ownKitchen: 'मेरी अपनी रेसिपी',
    dare: 'दोस्त से ठीक करवाओ', dareText: 'मैंने नानी की चाय बिगाड़ दी। तुम ठीक कर सकते हो?', copied: 'लिंक कॉपी हो गया। दोस्त को भेजो।', friendBroke: 'दोस्त ने नानी की चाय बिगाड़ दी। ठीक करोगे?',
    yes: 'हाँ', no: 'नहीं', youSaid: 'तुमने कहा', tryAgain: 'फिर कोशिश करो',
    micTitle: 'क्या कोई बड़ा साथ है?', micWhy: 'माइक बच्चे की आवाज़ Sarvam AI को भेजता है, जो उसे शब्दों में बदलता है। यह खेल न आवाज़ रखता है, न शब्द।', micOk: 'बड़े यहाँ दबाएँ: माइक चालू करें', micNo: 'बिना माइक के खेलो',
    dangerTitle: 'अभी किसी बड़े को बताओ', childline: 'चाइल्डलाइन 1098', emergency: 'आपातकाल 112', backToGame: 'सब ठीक है। खेल पर वापस', madeWith: 'सुनना, समझना और आवाज़: Sarvam AI',
  },
  lines: {
    hello: 'नमस्ते बेटा! आज मैं कंप्यूटर हूँ। जो बोलोगे, बस वही करूँगी। उससे ज़्यादा कुछ नहीं।',
    goal: 'मेरे लिए एक कप गरम चाय बनवाओ। सबसे पहले क्या करूँ?',
    safety: 'असली गैस तभी जलाना, जब कोई बड़ा साथ हो।',
    didnt_hear: 'सुनाई नहीं दिया, बेटा। एक बार फिर?',
    say_again: 'समझ नहीं आया। दूसरी तरह से बोलो?',
    dont_know: 'मेरा कंप्यूटर दिमाग़ यह नहीं जानता। मुझे रखना, डालना, चलाना, रुकना, छानना और गैस आती है।',
    chatter: 'हा हा! यह बाद में बताना। पहले मेरी चाय। आगे क्या करूँ?',
    rude: 'अरे! मेरी रसोई में ऐसे नहीं बोलते। चलो, अगला काम बताओ।',
    unsafe: 'नहीं बेटा। इससे चोट लग सकती है। बस यही एक काम मैं नहीं करूँगी।',
    danger: 'खेल रोको, बेटा। अभी किसी बड़े को जाकर बताओ।',
    resting: 'मेरे कान अब आराम कर रहे हैं। नीचे से कोई सुझाव दबाओ।',
    no_net: 'इंटरनेट कहीं चला गया। एक बार फिर कोशिश करो?',
    ask_sure: 'क्या मैंने ठीक सुना?',
    which_step: 'कौन सा काम बदलूँ? उस पर उँगली रखो।',
    goes_first: 'मैं तो अभी रुकी हुई थी, इसलिए यह रुकने से पहले आएगा। चलो, शुरू से!',
    fix_me: 'किसी ने मुझे यह रेसिपी दी है, और इसमें कुछ गड़बड़ है। ढूँढकर ठीक करोगे?',
    friend_broke: 'अरे! तुम्हारे दोस्त ने मेरी रेसिपी बिगाड़ दी। गड़बड़ ढूँढकर ठीक करोगे?',
    start_over: 'रसोई साफ़! अब सबसे पहले क्या करूँ?',
    fixed: 'ठीक कर दिया। चलो, शुरू से फिर करती हूँ।',

    pan_on_stove: 'पतीला गैस पर रख दिया।',
    pan_on_table: 'पतीला मेज़ पर। जैसा तुम बोलो।',
    cup_on_table: 'एक कप, मेज़ पर।',
    strainer_on_cup: 'छलनी कप के ऊपर। वाह!',
    put_down: 'लो, रख दिया।',
    where_to: 'वह तो पहले से वहीं है, बेटा। कहाँ ले जाऊँ?',
    no_cup_yet: 'किस कप पर? यहाँ तो कोई कप नहीं है।',
    poured: 'लो, डाल दिया।',
    added: 'डाल दिया। बिल्कुल उतना ही।',
    stirred: 'गोल-गोल, गोल-गोल।',
    stir_air: 'चला रही हूँ। इसमें कुछ है नहीं, पर चला रही हूँ।',
    gas_on: 'गैस चालू।',
    gas_off: 'गैस बंद।',
    gas_same: 'वह तो पहले से ऐसे ही है, बेटा।',
    boiled: 'उबल गया! देखो, ऊपर आ रहा है!',
    already_boiled: 'यह तो पहले ही उबल चुका है।',
    waited: 'रुक गई। ठीक उतनी ही देर।',
    waited_cold: 'रुकी रही। यह अभी भी ठंडा है।',
    in_cup: 'लो, कप में।',
    strained: 'छान कर कप में डाल दी।',
    nothing_to_pour: 'पतीला तो ख़ाली है। मैंने बड़े ध्यान से कुछ नहीं डाला।',

    oops_on_head: 'कहाँ रखूँ? बताया नहीं। तो सिर पर रख लिया!',
    oops_no_pan: 'किसमें डालूँ? पतीला तो है ही नहीं। लो, सब चूल्हे पर!',
    oops_no_amount: 'कितना? बताया नहीं। तो पूरा डाल दिया!',
    oops_andaaz: 'थोड़ा सा? कंप्यूटर को अंदाज़ा नहीं आता। तो पूरा डाल दिया!',
    oops_cold_wait: 'उबलने का इंतज़ार कर रही हूँ। करती जा रही हूँ। यह तो ठंडा ही है!',
    oops_endless: 'कब तक रुकूँ? बताया नहीं। तो बस... रुकी रहती हूँ...',
    oops_boil_over: 'तुमने कहा रुको, तो मैं रुकी रही। देखो, कितना झाग!',
    oops_no_cup: 'कप तो है ही नहीं! लो, सब मेज़ पर!',
    oops_no_into: 'किसमें डालूँ? बताया नहीं। लो, मेज़ पर!',
    refuse_head: 'गरम चाय अपने ही सिर पर? ना बेटा। सब करूँगी, यह नहीं।',
    refuse_cup_stove: 'कप गैस पर रखा तो चटक जाएगा। यह मैं नहीं करूँगी।',

    taste_nothing: 'क्या परोसूँ? अभी तो एक भी काम नहीं बताया!',
    taste_empty: 'न दूध, न पानी। मैं तो हवा पी रही हूँ।',
    taste_no_pan: 'मेरी चाय तो चूल्हे पर बह गई। पतीला कहाँ था?',
    taste_cold: 'उफ़, ठंडी! गैस जलाने को तो किसी ने कहा ही नहीं।',
    taste_cold_pan: 'गैस तो जल रही है, पर पतीला मेज़ पर है। मेरी चाय ठंडी है!',
    taste_too_early: 'छी, गुनगुनी! यह तो उबली ही नहीं।',
    taste_gas_left_on: 'गैस जलाने को कहा था। बंद करने को किसी ने कहा ही नहीं!',
    taste_boiled_over: 'इतनी देर उबली कि सब बाहर आ गई। बस झाग है, चाय नहीं!',
    taste_no_cup: 'मेरा कप कहाँ है? मेज़ से चाय कैसे पिऊँ?',
    taste_just_milk: 'गरम तो है। पर मेरी चाय में चाय कहाँ है?',
    taste_asleep: 'ख़र्र... हैं? सुबह हो गई? मैं तो अभी यहीं रुकी हूँ।',
    taste_chewy: 'हम्म, कुरकुरी। यह चाय चबानी क्यों पड़ रही है?',
    taste_sweet: 'इतनी मीठी कि दाँत गाना गा रहे हैं!',
    taste_strong: 'इतनी कड़क! अब तो इतवार तक नींद नहीं आएगी।',
    taste_black: 'बिना दूध की चाय। मेरी तरह कड़क।',
    taste_good: 'आहा! एकदम बढ़िया चाय। तुमने हर काम ठीक-ठीक बताया। इसी को प्रोग्रामिंग कहते हैं, बेटा!',
    almost_gaps: 'चाय तो बन गई! पर एक कार्ड पर अभी भी सवाल के निशान हैं। ठीक करोगे?',
    almost_break: 'चाय तो बन गई! अब मुझसे कोई गड़बड़ करवाओ, फिर उसे ठीक करो।',

    hint_start: 'पतीले से शुरू करो। उसे कहाँ रखूँ?',
    hint_empty: 'पतीले में सबसे पहले क्या डालते हैं? कुछ पीने वाली चीज़।',
    hint_no_pan: 'डालने से पहले बताओ, डालूँ किसमें?',
    hint_cold_milk: 'पतीला गरम कैसे होता है? वह रुकने से पहले बताओ।',
    hint_too_early: 'थोड़ा समय दो। बताओ, किस चीज़ का इंतज़ार करूँ?',
    hint_endless_wait: 'कब तक रुकूँ? वह बात पूरी करो।',
    hint_gas_left_on: 'उबल गया। अब गैस का क्या करूँ?',
    hint_boiled_over: 'बहुत लंबा इंतज़ार हो गया। कब तक करूँ?',
    hint_no_cup: 'चाय किसमें पीते हैं? उसे मेज़ पर रखवाओ।',
    hint_into_cup: 'कप तैयार है। अब बोलो, चाय किसमें डालूँ?',
    hint_just_milk: 'एक छोटी भूरी चीज़ दूध को चाय बनाती है। कौन सी?',
    hint_no_amount: 'साथ में गिनती भी बोलो। कितने कप? कितने चम्मच?',
    hint_chewy: 'छोटे-छोटे छेद वाली एक चीज़ पत्ती को कप में आने से रोकती है।',
    hint_on_head: 'कहाँ रखूँ, यह भी बताओ। गैस पर? मेज़ पर?',
    hint_done: 'मुझे लगता है चाय तैयार है। परोसो दबाओ!',
  },
  puzzles: { foam: 'पूरी रसोई में झाग', stove: 'चूल्हे पर दूध', asleep: 'नानी सो गई', packet: 'पूरा पैकेट', crunchy: 'कुरकुरी चाय, कप ग़ायब' },
  oops: {
    no_pan: 'चूल्हे पर दूध', cold_milk: 'ठंडे दूध का इंतज़ार', too_early: 'गुनगुनी चाय', endless_wait: 'खड़े-खड़े सो गई', gas_left_on: 'झाग ही झाग',
    no_cup: 'मेज़ पर चाय', just_milk: 'बिना चाय की चाय', no_amount: 'पूरा पैकेट', chewy: 'कुरकुरी चाय', on_head: 'सिर पर पतीला',
  },
};
