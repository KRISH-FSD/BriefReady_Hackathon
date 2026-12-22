import terms from "./qualityTerms.json" with { type: "json" };
const match = (words:string[], tail:string) => new RegExp("\\b(?:"+words.join("|")+") "+tail+"\\b","gi");
const rules = [
 [match(terms.quantity, "(?:different )?(?:pages?|users?|products?|files?|reports?|screens?|languages?|formats?|locations?|devices?|images?|roles?)"),"Unspecified quantity","What exact number or range do you need for"],
 [match(terms.frequency, "(?:refresh|update|sync|send|notify|check|back up)"),"Unspecified frequency","What schedule should replace"],
 [match(terms.quality,"(?:performance|security|protection|quality|coverage|reliability|results?)"),"Quality target","What measurable acceptance criterion should define"],
] as const;
export function* qualityIssues(text:string){
 for(const [pattern,label,prompt] of rules)for(const hit of text.matchAll(pattern)){
 yield {label,quote:hit[0],index:hit.index,question:prompt+" “"+hit[0]+"”?"};
 }
}
