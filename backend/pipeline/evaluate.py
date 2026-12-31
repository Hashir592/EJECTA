# Project brief (AI) step 5 of 5: evaluate the model on held-out data (metrics + ROC curves).
"""Evaluate each held-out grain using macro metrics and class-specific ROC curves."""
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix, roc_curve, auc
from .gather import FEATURES

def evaluate(model, test):
    classes = model.classes_.tolist()
    truth = test.label
    prob = model.predict_proba(test[FEATURES])
    pred = model.classes_[prob.argmax(axis=1)]
    precision, recall, f1, _ = precision_recall_fscore_support(truth, pred, average="macro", zero_division=0)
    roc = {}
    for index, label in enumerate(classes):
        fpr, tpr, _ = roc_curve(truth == label, prob[:, index])
        roc[label] = dict(fpr=fpr.tolist(), tpr=tpr.tolist(), auc=float(auc(fpr, tpr)))
    return dict(classes=classes,accuracy=float(accuracy_score(truth,pred)),precision=float(precision),
        recall=float(recall),f1=float(f1),confusion_matrix=confusion_matrix(truth,pred,labels=classes).tolist(),roc=roc)

