// Registration uses the same knowledge and FAQ fields as the owner's editor.
export const starterQuestions = {
  en: ['Do I need an appointment?', 'How can I pay?', 'What should I bring?'],
  fr: ['Faut-il prendre rendez-vous ?', 'Comment puis-je payer ?', 'Que dois-je apporter ?']
};
export const tones = ['Friendly and concise', 'Professional and formal', 'Warm and reassuring'];

const valid = (text, max) => typeof text === 'string' && text.trim() && text.length <= max;

export function initialAssistant(input) {
  if (input === undefined) return {enabled:false,name:'Assistant',style:tones[0],language:'',info:'',rules:'',questions:'name and phone number',faqs:[]};
  const questions = input?.locale === 'fr' ? starterQuestions.fr : starterQuestions.en;
  if (!valid(input?.info, 6000) || !valid(input?.rules, 3000) || !tones.includes(input?.style)
      || !Array.isArray(input?.answers) || input.answers.length !== questions.length
      || !input.answers.every(answer => valid(answer, 1500))) return null;

  return {
    enabled: true, name: 'Assistant', style: input.style, language: '',
    info: input.info.trim(), rules: input.rules.trim(), questions: 'name and phone number',
    faqs: questions.map((q, i) => ({q, a: input.answers[i].trim(), keywords: ''}))
  };
}
