import type { Item } from "./analysis.ts";

// Only reuse exact, short spans. Keep other speakers and proposed work out
// of the project description, including text that looks like instructions.
function safe(value: string) {
  return (
    value.length <= 85 &&
    !/ignore|instructions?|system prompt|https?:|@|[<>\r\n]/i.test(value)
  );
}
export function questionOptions(item: Item, rows: Item[]): string[] {
  if (
    item.status === "Confirmed" ||
    item.optional ||
    (item.speaker && item.speaker !== "client")
  )
    return [];
  const quote = item.quote;
  if (!safe(quote)) return [];
  const cited = quote ? "“" + quote + "”" : "";
  const tasks = rows.filter(
    (i) =>
      i.task &&
      i.speaker === "client" &&
      i.status === "Confirmed" &&
      i.polarity === "include" &&
      !i.answer &&
      i.quote &&
      safe(i.quote),
  );
  const anchor =
    tasks.find((i) => i.label === "Deliverable" || i.label === "Redesign") ??
    tasks.find(
      (i) =>
        i.label !== "User action" &&
        !i.related?.some((id) =>
          rows.some((r) => r.id === id && r.label === "Feature context"),
        ),
    );
  const name =
    anchor && anchor.quote.length <= 48
      ? "“" + anchor.quote + "”"
      : "this project";
  const work = tasks.map((t) => t.quote).join(" ");
  const visual = /logo|brochure|style guide|flyer|poster|brand identity/i.test(
    work,
  );
  const app = /\bapp\b/i.test(work);
  const data = /dashboard|reports?|exports?/i.test(work);
  const shop = /checkout|online store|shopping cart/i.test(work);
  const transfer = /uploads?|downloads?/i.test(work);
  const option = (...strings: string[]) => [...new Set(strings)];
  if (item.conflict) {
    const values = [
      ...new Set(
        rows
          .filter(
            (i) =>
              i.conflict === item.conflict &&
              i.status === "Unclear" &&
              i.quote &&
              safe(i.quote),
          )
          .map((i) => "“" + i.quote + "”"),
      ),
    ];
    if (values.length !== 2) return [];
    const pair = values.join(" and ");
    return option(
      "How should we reconcile " + pair + " before starting work?",
      "Which parts of " + pair + " should apply to the final brief?",
    );
  }
  if (
    item.label === "Conditional work" &&
    /where applicable|where required|as needed/i.test(quote)
  )
    return option(
      "When would you need " + cited + "?",
      "What would trigger this part of the work?",
    );
  if (item.category === "Deadline") {
    const milestone = item.label.replace(/ date$/i, "").toLowerCase();
    if (quote)
      return option(
        "You mentioned " +
          cited +
          ". What exact " +
          milestone +
          " date, including the year, should we use?",
        "For " +
          name +
          ", which calendar date should replace " +
          cited +
          " for " +
          milestone +
          "?",
      );
    return option(
      "What delivery date, including the year, should we plan for " +
        name +
        "?",
      "What final delivery date should we plan for " +
        name +
        ", and is it fixed?",
    );
  }
  const cap = rows
    .find((i) => i.label === "Page count" && i.status === "Confirmed")
    ?.quote.match(/\b(?:up\s*to|at most|no more than)\s+(\d+) pages?\b/i)?.[1];
  if (item.label === "Pages" && cap)
    return option(
      "Which pages should we include within the " + cap + "-page limit?",
      "How would you divide the available " +
        cap +
        " pages between the sections of your site?",
    );
  if (item.label === "Product count")
    return option(
      "How many products should be listed at launch?",
      "How many products and categories should the first version display?",
    );
  if (
    item.label === "Product assets" &&
    rows.some((r) => r.polarity === "exclude" && /prices?/i.test(r.quote))
  )
    return option(
      "Who will supply the product images and specifications?",
      "Which product materials are ready and who will prepare the rest?",
    );
  if (item.label === "Product assets")
    return option(
      "Who will supply the product images and any descriptions or prices you want displayed?",
      "Which product details and images can you provide, and who will prepare the rest?",
    );
  if (item.label === "Product journey") {
    const excluded = rows.some(
      (i) =>
        i.polarity === "exclude" &&
        i.status === "Confirmed" &&
        /payment/i.test(i.quote),
    );
    return option(
      "Should visitors only browse products, or also send enquiries or place orders" +
        (excluded ? " without online payment" : "") +
        "?",
      "What should a visitor be able to do after viewing a product?",
    );
  }
  if (item.label === "Catalogue updates")
    return option(
      "Who should update product listings after launch?",
      "How do you want product images and details to be kept up to date?",
    );
  switch (item.label) {
    case "Comparison baseline":
    case "Quality target":
    case "Acceptance threshold":
      return option(
        "How should we measure " + cited + " for " + name + "?",
        "What target would make " + cited + " acceptable to you?",
      );
    case "Unspecified quantity":
      return option(
        "You mentioned " + cited + ". What number or range should we plan for?",
        "What minimum and maximum would you expect for " + cited + "?",
      );
    case "Unspecified frequency":
      return option(
        "What schedule should we follow for " + cited + "?",
        "How often should this happen, and what should trigger it?",
      );
    case "Platforms":
      return option(
        "Which mobile platforms and versions must " + name + " support?",
        "Which devices should we test " + name + " on before release?",
      );
    case "Data source":
      return option(
        "Where will the data for " + name + " come from?",
        "Which source should we connect, and can you share sample data?",
      );
    case "Handoff":
      return option(
        "Which file formats do you need for " + name + "?",
        "How will you use the finished files, and do you need editable originals?",
      );
    case "Trigger":
      return option(
        "What event or schedule should start " + name + "?",
        "When should the workflow run, and what input starts it?",
      );
    case "Pages":
      return option(
        "Which pages should we include in " + name + "?",
        "Can you list the page names for " +
          name +
          " and what visitors should do on each?",
      );
    case "Functionality":
      return option(
        "What should visitors be able to do on " + name + "?",
        "What is the most important action visitors should be able to complete on " +
          name +
          "?",
      );
    case "Possible device requirement":
      return option(
        "You mentioned " +
          cited +
          " under skills. Should " +
          name +
          " meet that requirement, and on which devices?",
        "Do you want device compatibility tested for " +
          name +
          ", or is " +
          cited +
          " only a hiring preference?",
      );
    case "Possible quality expectation":
      return option(
        "Should " +
          name +
          " also be " +
          cited +
          ", and what example would meet that expectation?",
        "Is " +
          cited +
          " a requirement for " +
          name +
          " or a preference for the freelancer’s experience?",
      );
    case "Design or quality": {
      const performance =
        /fast|quick|reliable|scalable|secure|accessible|performant/i.test(
          quote,
        );
      return option(
        "For " + name + ", what would " + cited + " mean in practice?",
        performance
          ? "How should we measure whether " + name + " is " + cited + "?"
          : "Can you share an example of " +
              cited +
              " for " +
              name +
              " and explain what you like about it?",
      );
    }
    case "Possible scope":
    case "Conditional work":
    case "Possible request":
      return option(
        "Should we include " +
          cited +
          " in the first delivery or leave it out for now?",
        item.label === "Conditional work"
          ? "What needs to happen before we include " + cited + "?"
          : "How should we treat " +
              cited +
              " when agreeing the scope of " +
              name +
              "?",
      );
    case "Page count":
      return option(
        "You mentioned " + cited + ". How many pages should we plan for?",
        "What exact page count should we use for " + name + "?",
      );
    case "Budget":
      return quote
        ? option(
            "You mentioned " +
              cited +
              ". What amount and currency should we use?",
            "For " +
              name +
              ", what spending limit and currency should we confirm?",
          )
        : [];
    case "Materials":
      return option(
        "What materials do you already have for " + name + "?",
        data
          ? "Which data sources or sample files are available for " + name + "?"
          : visual
            ? "Which brand references or existing artwork can you share for " +
              name +
              "?"
            : transfer
              ? "What sample files can we use to check the file handling for " +
                name +
                "?"
              : "Which text, images or reference materials can you share for " +
                name +
                "?",
      );
    case "Responsibilities":
      return option(
        "Who will supply the materials for " + name + "?",
        "Who will provide " +
          (data
            ? "the data"
            : visual
              ? "the design references"
              : "the content") +
          " for " +
          name +
          ", and when will it be ready?",
      );
    case "Approval":
      return option(
        "What will you check before approving " + name + "?",
        shop
          ? "What should a customer be able to complete for you to approve " +
              name +
              "?"
          : data
            ? "How should we check the results in " +
              name +
              " against your expected data?"
            : app
              ? "Which user actions must work for you to approve " + name + "?"
              : visual
                ? "What should the final design for " +
                  name +
                  " look like for you to sign it off?"
                : "Which checks must " + name + " pass before you sign off?",
      );
    case "Requirements":
      if (
        visual &&
        !rows.some(
          (r) =>
            r.label === "Handoff" ||
            (r.speaker === "client" &&
              /\b(?:svg|png|pdf|eps|psd|figma|file formats?)\b/i.test(r.quote)),
        )
      )
        return option(
          "Which sizes and file formats do you need for " + name + "?",
          "How will the design be used, and what file formats do you need?",
        );
      return option(
        "What specific requirements should " + name + " meet?",
        visual
          ? "Which sizes and file formats do you need for " + name + "?"
          : app
            ? "Which devices should " + name + " support?"
            : "Which details are essential for the first delivery of " +
              name +
              "?",
      );
    default:
      return [];
  }
}

export function personalise(rows: Item[]) {
  for (const item of rows) {
    if (item.status === "Confirmed" || item.optional) continue;
    const choices = questionOptions(item, rows);
    if (choices.length) {
      item.question = choices[0];
      item.generatedQuestion = item.question;
    }
  }
  return rows;
}
