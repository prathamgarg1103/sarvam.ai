// Dal in the pressure cooker. Teaches loops: do something again and again until it is time to stop.
import { answersCooker, cleanCooker, freshCooker, hintCooker, ideasCooker, MOST_COOKER, pythonCooker, runCooker, tasteDal } from '../game/cooker.ts';
import type { Level } from './level.ts';

const count = (name: string, means: string) => ({ type: 'number', most: MOST_COOKER[name]!, means }) as const;

export const cooker: Level = {
  id: 'cooker',
  goal: 'goal_dal',
  vocabulary: {
    actions: {
      put: { means: 'put the cooker down somewhere', items: { cooker: 'the cooker, pressure cooker, kukar, कुकर, प्रेशर कुकर' }, details: { on: { type: 'choice', choices: { stove: 'on the stove, on the gas, chulhe par, गैस पर, चूल्हे पर, गॅसवर', table: 'on the table or counter, mez par, मेज़ पर' } } } },
      pour: { means: 'pour water into the cooker', items: { water: 'water, paani, पानी' }, details: { cups: count('cups', 'how many cups of water') } },
      add: { means: 'add something dry', items: { dal: 'dal, daal, lentils, दाल', salt: 'salt, namak, नमक', haldi: 'haldi, turmeric, हल्दी' }, details: { cups: count('cups', 'cups of dal only'), spoons: count('spoons', 'spoons of salt or haldi only') } },
      close: { means: 'put the lid on the cooker and close it, dhakkan lagao, dhakkan band karo, ढक्कन लगाओ, ढक्कन बंद करो', items: { lid: 'the lid, dhakkan, ढक्कन' } },
      open: { means: 'open the cooker, take the lid off, dhakkan kholo, cooker kholo, ढक्कन खोलो, कुकर खोलो', items: { lid: 'the lid, dhakkan, ढक्कन' } },
      gas: { means: 'turn the gas, stove or flame on or off', details: { state: { type: 'choice', choices: { on: 'on, jalao, chalu, जलाओ, चालू', off: 'off, band karo, bujhao, बंद करो, बुझाओ' } } } },
      wait: {
        means: 'wait, ruko, रुको: for a number of whistles, until the steam is gone, or for some minutes',
        details: { whistles: count('whistles', 'how many whistles, whistle, seeti, seetiyan, सीटी, सीटियाँ, शिट्टी, शिट्ट्या, সিটি, হুইসেল, વ્હિસલ, સીટી, ਸੀਟੀ, ਸੀਟੀਆਂ, விசில், విజిల్, ವಿಸಿಲ್, വിസിൽ, ସିଟି, ହୁଇସିଲ, ఈల, ಸೀಟಿ, ಶಿಳ್ಳೆ, शिटी, சீட்டி'), until: { type: 'choice', choices: { nosteam: 'until the steam or pressure is gone, until it cools, bhaap nikalne tak, thanda hone tak, भाप निकलने तक, ठंडा होने तक' } }, minutes: count('minutes', 'minutes') },
      },
    },
    sayings: [
      '"three whistles", "teen seeti aane do", "teen seeti lagao" and "तीन सीटी आने दो" are one step: wait with whistles 3.',
      'Any sentence with a number of whistles is wait with that number of whistles, also when it says "until the whistles have blown". It is never about steam.',
      '"wait for the whistles", "seeti aane do" and "सीटी आने दो" with no number are wait with nothing else.',
      '"gas off after 3 whistles" and "teen seeti ke baad gas band karo" are two steps: wait with whistles 3, then gas off.',
      '"open it when the steam has gone" and "bhaap nikal jaaye tab kholo" are two steps: wait until nosteam, then open the lid.',
      '"make dal" and "dal banao" are not one step. She does not know how to make dal, so the intent is unknown.',
    ],
    listenFor: {
      en: ['pressure cooker', 'cooker', 'dal', 'lentils', 'water', 'salt', 'haldi', 'turmeric', 'lid', 'whistle', 'whistles', 'seeti', 'steam', 'stove', 'gas', 'cups', 'spoons', 'Nani'],
      hi: ['कुकर', 'दाल', 'पानी', 'नमक', 'हल्दी', 'ढक्कन', 'ढक्कन लगाओ', 'ढक्कन खोलो', 'सीटी', 'तीन सीटी', 'सीटियाँ', 'भाप', 'गैस', 'चूल्हा', 'कप', 'चम्मच', 'नानी', 'बंद करो', 'चालू करो'],
    },
  },
  clean: cleanCooker, run: runCooker, taste: tasteDal, hint: hintCooker, ideas: ideasCooker, answers: answersCooker, python: pythonCooker, fresh: freshCooker,
};
