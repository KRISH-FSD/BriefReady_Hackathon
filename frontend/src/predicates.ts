export type Add = (
  category: string,
  label: string,
  quote: string,
  start: number,
  question?: string,
  task?: boolean,
) => void;
export const modality =
  /\b(?:if|unless|assuming|could|might|maybe|may|optional|possibly|later|eventually|pending|perhaps|consider|instead|subject to|provided that|depending on|once|when|only if|phase two|would like to explore)\b/i;
export const negative =
  /\b(?:no|not|never|without|avoid|exclude|remove|skip|except|ignore|drop|rather than|instead of)\b|n['’]t\b/i;
export const action =
  /^(?:call|text|message|invite|rate|reorder|reserve|categorize|categorise|classify|hide|unhide|archive|restore|sign|rename|enable|disable|scan|explore|place|set|close|transfer|follow|stay in touch|see|use|browse|manage|create|publish|change|update|modify|view|review|request|submit|track|send|deliver|save|store|upload|download|edit|delete|add|remove|search|filter|sort|choose|select|pay|complete|contact|export|import|schedule|book|cancel|approve|reject|assign|monitor|receive|share|print|register|post|order|compare|access|generate|display|list|highlight|show|forward|notify|route|sync|collect|capture|process|validate|calculate|refresh|read|write|respond|sign in|log in|check out)\b/i;
export const surface =
  /\b(?:pages?|homepage|directory|website|site|app|application|dashboard|portal|platform|store|form|system|tool|workbook|report|screen|interface|service|module|integration|button|menu|it|they)$/i;
export const people =
  /\b(?:workers?|users?|visitors?|clients?|buyers?|customers?|admins?|administrators?|employees?|researchers?|members?|shoppers?|team|staff|operators?|students?|managers?|editors?|vendors?|sellers?|patients?|drivers?|teachers?|guests?|agents?)$/i;

export function pieces(body: string) {
  // Split coordinated predicates, keeping object lists and their qualifiers together.
  const chunks = body.split(/,\s*(?:and\s+)?|\s+and\s+/i);
  const result: string[] = [];
  let at = 0,
    from = 0;
  for (const chunk of chunks) {
    const index = body.indexOf(chunk, at);
    if (
      index > 0 &&
      action.test(chunk) &&
      chunk.includes(" ") &&
      body.slice(from, at).includes(" ") &&
      !/^(?:order|contact|request|review|delivery|post|stock|user|product|access) (?:details|status|information|history|number|counts?|data|name|quantities|options|codes?|methods?)\b/i.test(
        chunk,
      )
    ) {
      result.push(body.slice(from, at).trim());
      from = index;
    }
    at = index + chunk.length;
  }
  result.push(body.slice(from).trim());
  return result;
}
