# Voxfield — Voice of the customer

A redesigned, browser-local e-commerce feedback intelligence workspace based on Reviewlens and inspired by the original academic Flipkart sentiment analysis project.

**Live demo:** https://voxfield-feedback-demo.vercel.app

The previous Reviewlens demo URL also serves this version.

## Features

- English text sentiment classification using TF-IDF and multiclass logistic regression, with a model trained on illustrative examples.
- Sentiment distribution, star ratings, weekly review-volume trends, review themes and product scorecards.
- Product-by-topic negative-feedback matrix, drill-downs, rating/model disagreements and uncertain prediction flags for human review.
- CSV data import, review-level and product-summary export, search and combined sentiment/product/topic/flag filters.
- Single-review classification and local addition to the working dataset.

## Run locally

From this directory, run `python -m http.server 8000 --directory public` and open http://localhost:8000. The static browser app is in `public/` and includes the trained model. No API key, server-side database, or account is required.

CSV format: required review_text (or review/text/comment); optional product, rating (1–5), date (YYYY-MM-DD). Up to 2 MB / 2,000 rows. Invalid or missing dates are treated as undated. Weekly trends include only dated rows and show the latest 16 populated weeks. All records remain in browser memory, so refresh resets the dataset. Export before leaving.

Run `node test-model.cjs` for model, CSV parsing, product aggregation, date and review-flag logic tests. Retrain with scikit-learn using `python train.py`.

## Limitations

This is a portfolio prototype, not a commercially validated AI service. The model is trained on illustrative English reviews, not a representative production dataset; estimated probabilities are not calibrated, and unsupported, mixed, sarcastic, multilingual or unfamiliar text may be misclassified. Rating mismatch means strongly conflicting model sentiment and rating, and uncertainty is based on model features or estimated probability below 60%; neither indicates fraud or an invalid review. Keyword topics overlap. The sample dataset and dates are fictional. No live e-commerce scraping or customer-data uploads are performed. The earlier Flask project is retained separately at repository root.
