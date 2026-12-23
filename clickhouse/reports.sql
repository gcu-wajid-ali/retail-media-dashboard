-- Reporting queries behind the dashboard (ClickHouse, public Amazon reviews slice).

-- 1. Category league table (used by GET /analytics/categories)
SELECT product_category, count() AS reviews, round(avg(star_rating), 2) AS avg_rating,
       round(avg(verified_purchase), 3) AS verified_share
FROM analytics.reviews
GROUP BY product_category
ORDER BY reviews DESC
LIMIT 10;

-- 2. Daily volume with a rolling 7-day average, per category
SELECT product_category, review_date, reviews,
       round(avg(reviews) OVER (PARTITION BY product_category ORDER BY review_date
                                ROWS BETWEEN 6 PRECEDING AND CURRENT ROW), 1) AS reviews_7d_avg
FROM (
    SELECT product_category, review_date, count() AS reviews
    FROM analytics.reviews
    WHERE product_category IN ('Books', 'Apparel', 'Beauty')
    GROUP BY product_category, review_date
)
ORDER BY product_category, review_date
LIMIT 20;

-- 3. Rating distribution for one category (share of reviews per star rating)
SELECT star_rating, count() AS reviews,
       round(100 * count() / sum(count()) OVER (), 1) AS pct
FROM analytics.reviews
WHERE product_category = 'Beauty'
GROUP BY star_rating
ORDER BY star_rating;

-- 4. Most-reviewed products with a helpfulness signal
SELECT product_id, product_category, count() AS reviews,
       round(avg(star_rating), 2) AS avg_rating,
       sum(helpful_votes) AS helpful_votes
FROM analytics.reviews
GROUP BY product_id, product_category
HAVING reviews >= 200
ORDER BY helpful_votes DESC
LIMIT 10;
