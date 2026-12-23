-- NOT YET RUN. Optional self-study step for you to run in your own AWS account (eu-west-3 so it is
-- in the same region as the public bucket). Athena bills per data scanned; the folder is ~48 GB of Parquet
-- (columnar, so only referenced columns are read; a full-column scan is roughly cents). Check the
-- 'Data scanned' figure after each query.
CREATE DATABASE IF NOT EXISTS retail_media_demo;

CREATE EXTERNAL TABLE IF NOT EXISTS retail_media_demo.amazon_reviews (
  marketplace string, customer_id bigint, review_id string, product_id string, product_parent bigint,
  product_title string, product_category string, star_rating int, helpful_votes int, total_votes int,
  vine string, verified_purchase string, review_headline string, review_body string,
  review_date date, year int
)
STORED AS PARQUET
LOCATION 's3://datasets-documentation/amazon_reviews/'
TBLPROPERTIES ('parquet.compression' = 'SNAPPY');

-- Same report as clickhouse/reports.sql #1, for comparing the two engines.
SELECT product_category, count(*) AS reviews, round(avg(star_rating), 2) AS avg_rating
FROM retail_media_demo.amazon_reviews
WHERE year = 2015
GROUP BY product_category
ORDER BY reviews DESC
LIMIT 10;
