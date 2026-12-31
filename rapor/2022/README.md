# 2022 ödev raporu

> Üniversite ödevinin özgün raporu, 5 Şubat 2022. Metin olduğu gibi İngilizce bırakıldı, kaynak kod bölümleri çıkarıldı. Buradaki sonuçlar eski SVM modelinindir; yeni sürüm [ana sayfada](../../README.md) anlatılıyor.

**Final report** · Helin Duygu Uçar · 05/02/2022

## 1 Project name

Artificial Intelligence Application that Knows Numbers with Python

## 2 Scope and short description of project

Creating an artificial intelligence application that can predict the numbers we draw interactively with Support Vector Machines from Machine Learning Algorithms.

## 3 Updates about method of problem solution

We fixed the SVM model mismatch issue by updating the SVM package. I could not get a printout for the classification report. I expected to output the classification report in another file by executing the wrong code file every time I run the code. I resolved this by consulting you. Sometimes it has the feature of predicting the drawn numbers sometimes incorrectly. For this, I think the machine needs to be trained with more handwritten datasets.

## 4 What have changed since last report

All problems have been fixed. Our system, which we trained using machine learning as we wanted, was successful in estimating all the numbers drawn with the interface we created.

## 5 Short plan with checked out stages of project

- Receiving the datasets on which we will train the model – 25.10.2021 DONE
- Training the model with the data set – 30.10.2021 DONE
- Coding the main program – 02.11.2021 DONE
- Interface coding – 10.11.2021 DONE

## 6 Description

In the project, it was necessary to download the MNIST dataset and create an SVM model trained with handwritten numbers from machine learning algorithms for number estimation. On the page where we got the dataset, it says that the files are not in any normal standard image format. We had to create our own program to read them. For this, we created a code called mnsit_extractor.

*[kod çıkarıldı]*

We train our artificial intelligence using the SVM model with the mnist file we created in the next step. We classified the machine learning application we trained and printed the evaluation of the errors and accuracy rates as a report.

*[kod çıkarıldı]*

Results 1–3: Classification report of the trained program *(raporda aynı çıktının üç ekran görüntüsü vardı, burada biri duruyor)*

![Sınıflandırma raporu: doğruluk 0.94](siniflandirma-raporu.png)

In general, the success of the model looks good because the target variable is already distributed evenly, so we can base the accuracy score. In addition, recall and precision values seem far from each other.

The model is considered successful if the Accuracy score is between 0 and 1, with scores approaching 1. Our result is 0.94 as seen in the results. It seems that we have been successful in our model.

Result 4: Confusion Matrix

![Karışıklık matrisi](karisiklik-matrisi.png)

We used the confusion matrix to cross-examine the errors in the relationship between actual and predicted values.

In the table, it is observed how the numbers match between the predictions in the actual part and the prediction part. For example, in the actual part, the number 2 was predicted as 10 times 0 among the predictions.

Finally, we designed an interface to test the program we trained.

*[kod çıkarıldı]*

Running Program Results

![0'dan 9'a on çizim; 7 rakamı 1 olarak tahmin edilmiş](cizim-denemeleri.png)

## 7 Postmortem analysis

Sometimes their predictions can be wrong. As you can see from the results. I think it needs to be trained with more handwritten images for this.
