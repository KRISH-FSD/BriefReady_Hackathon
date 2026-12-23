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


# The sample above stays comparable with past results. Score every test
# sentence separately, including coordinated and passive structures.
relations = {"obj": {"obj","dobj"}, "conj": {"conj"},
             "compound": {"compound"}, "nsubj:pass": {"nsubjpass","nsubj:pass"}}
counts = {label:[0,0] for label in relations}
test = list(sentences("test"))
docs = (Doc(nlp.vocab, words=[t[1] for t in sent]) for sent in test)
for sent, doc in zip(test,nlp.pipe(docs),strict=True):
    for row, token in zip(sent,doc,strict=True):
        label = row[7]
        if label in relations:
            counts[label][1] += 1
            counts[label][0] += int(token.dep_ in relations[label] and token.head.i+1 == int(row[6]))
print("Full UD test, matching label and head / gold",counts)
