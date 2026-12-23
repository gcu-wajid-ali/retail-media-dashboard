-- Athena (eu-west-3): same slice and reports as clickhouse/reports.sql, so the two engines can be compared.
--
-- Run for real in a personal AWS account (workgroup with a 10 GB scan cap, results bucket expiring after 1 day).
-- Both queries below succeeded; results match ClickHouse (e.g. Digital_Ebook_Purchase 444,602 reviews, avg 4.37).
--
-- Gotcha: the public files (s3://datasets-documentation/amazon_reviews/) are LZ4-compressed even though they are
-- named *.snappy.parquet, and Athena fails on them with HIVE_CURSOR_ERROR. So the same 3M-row slice is exported
-- from ClickHouse as real Snappy Parquet and uploaded to your own bucket:
--   SELECT review_date, marketplace, product_id, product_category, star_rating, helpful_votes, total_votes,
--          verified_purchase FROM analytics.reviews
--     FORMAT Parquet SETTINGS output_format_parquet_compression_method = 'snappy'
--   aws s3 cp reviews_2015_slice.parquet s3://<your-bucket>/data/reviews/ --region eu-west-3
-- Replace <your-bucket> below.

CREATE DATABASE IF NOT EXISTS retail_media_demo;

-- ClickHouse writes Date as a UInt16 (days since 1970-01-01), hence review_date int.
CREATE EXTERNAL TABLE IF NOT EXISTS retail_media_demo.reviews (
  review_date int, marketplace string, product_id string, product_category string,
  star_rating int, helpful_votes bigint, total_votes bigint, verified_purchase int
)
STORED AS PARQUET
LOCATION 's3://<your-bucket>/data/reviews/'
TBLPROPERTIES ('parquet.compression' = 'SNAPPY');

-- 1. Category league table (clickhouse/reports.sql #1). Scanned ~1.4 MB.
SELECT product_category, count(*) AS reviews, round(avg(star_rating), 2) AS avg_rating,
       round(avg(verified_purchase), 3) AS verified_share
FROM retail_media_demo.reviews
GROUP BY product_category
ORDER BY reviews DESC
LIMIT 10;

-- 2. Daily volume with a rolling 7-day average (clickhouse/reports.sql #2). Scanned ~5 KB.
SELECT product_category, review_date, reviews,
       round(avg(reviews) OVER (PARTITION BY product_category ORDER BY review_date
                                ROWS BETWEEN 6 PRECEDING AND CURRENT ROW), 1) AS reviews_7d_avg
FROM (
    SELECT product_category, date_add('day', review_date, DATE '1970-01-01') AS review_date, count(*) AS reviews
    FROM retail_media_demo.reviews
    WHERE product_category IN ('Books', 'Apparel', 'Beauty')
    GROUP BY 1, 2
)
ORDER BY product_category, review_date
LIMIT 20;
