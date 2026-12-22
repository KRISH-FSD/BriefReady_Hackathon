"""Check object attachment with UD token boundaries and spaCy's own labels."""
from corpora import sentences
import spacy
from spacy.tokens import Doc

nlp = spacy.load("en_core_web_sm", disable=["ner"])
for split in ("train","dev","test"):
    sample = [s for s in sentences(split) if any(t[7]=="obj" for t in s)][:150]
    docs = (Doc(nlp.vocab,words=[t[1] for t in sent]) for sent in sample)
    correct = total = 0
    for sent,doc in zip(sample,nlp.pipe(docs)):
        for row,token in zip(sent,doc):
            if row[7]=="obj":
                total += 1
                correct += token.dep_ in ("obj","dobj") and token.head.i+1==int(row[6])
    print(split,correct,total,"gold objects with matching label and head")
