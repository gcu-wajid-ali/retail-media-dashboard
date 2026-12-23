-- ClickHouse: load a slice of the public Amazon customer reviews dataset
-- (ClickHouse example dataset, Parquet on S3) as a stand-in for ecommerce event data.
CREATE TABLE IF NOT EXISTS analytics.reviews
(
    review_date        Date,
    marketplace        LowCardinality(String),
    product_id         String,
    product_category   LowCardinality(String),
    star_rating        UInt8,
    helpful_votes      UInt32,
    total_votes        UInt32,
    verified_purchase  UInt8
)
ENGINE = MergeTree
PARTITION BY toYYYYMM(review_date)
ORDER BY (product_category, review_date);

INSERT INTO analytics.reviews
SELECT
    review_date,
    marketplace,
    product_id,
    product_category,
    star_rating,
    helpful_votes,
    total_votes,
    verified_purchase = 'Y'
FROM url(
    'https://datasets-documentation.s3.eu-west-3.amazonaws.com/amazon_reviews/amazon_reviews_2015.snappy.parquet',
    'Parquet')
LIMIT 3000000;
