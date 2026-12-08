CREATE DATABASE IF NOT EXISTS `greenapplemovers`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `greenapplemovers`;

CREATE TABLE IF NOT EXISTS `seo_entries` (
  `route` VARCHAR(255) NOT NULL,
  `category` VARCHAR(32) NOT NULL DEFAULT 'other',
  `title` VARCHAR(512) NOT NULL DEFAULT '',
  `description` TEXT NOT NULL,
  `keywords` TEXT NOT NULL,
  `robots` VARCHAR(64) NOT NULL DEFAULT 'index, follow',
  `canonical` VARCHAR(512) NOT NULL DEFAULT '',
  `og_title` VARCHAR(512) NOT NULL DEFAULT '',
  `og_description` TEXT NOT NULL,
  `og_image` VARCHAR(512) NOT NULL DEFAULT '',
  `og_type` VARCHAR(64) NOT NULL DEFAULT 'website',
  `twitter_card` VARCHAR(64) NOT NULL DEFAULT 'summary_large_image',
  `twitter_title` VARCHAR(512) NOT NULL DEFAULT '',
  `twitter_description` TEXT NOT NULL,
  `twitter_image` VARCHAR(512) NOT NULL DEFAULT '',
  `json_ld` JSON NOT NULL,
  `in_sitemap` TINYINT(1) NOT NULL DEFAULT 1,
  `priority` VARCHAR(16) NOT NULL DEFAULT '0.8',
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`route`),
  KEY `idx_seo_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `blogs` (
  `id` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL,
  `title` VARCHAR(512) NOT NULL,
  `category` VARCHAR(128) NOT NULL DEFAULT 'Moving Tips',
  `author` VARCHAR(191) NOT NULL DEFAULT 'Moving Coordinator',
  `published_at` VARCHAR(32) NOT NULL DEFAULT '',
  `read_time` VARCHAR(64) NOT NULL DEFAULT '4 min read',
  `excerpt` TEXT NOT NULL,
  `featured_image` VARCHAR(512) NOT NULL DEFAULT '',
  `content_html` LONGTEXT NOT NULL,
  `faqs` JSON NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'published',
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_blogs_slug` (`slug`),
  KEY `idx_blogs_status_date` (`status`, `published_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `faqs` (
  `id` VARCHAR(128) NOT NULL,
  `page_route` VARCHAR(255) NOT NULL DEFAULT '/faqs',
  `question` TEXT NOT NULL,
  `answer` LONGTEXT NOT NULL,
  `category` VARCHAR(128) NOT NULL DEFAULT 'General Moving',
  `sort_order` INT NOT NULL DEFAULT 1,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_faqs_order` (`sort_order`),
  KEY `idx_faqs_route_order` (`page_route`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `static_pages` (
  `route` VARCHAR(255) NOT NULL,
  `category` VARCHAR(32) NOT NULL DEFAULT 'other',
  `stylesheets` JSON NOT NULL,
  `inline_styles` JSON NOT NULL,
  `inline_scripts` JSON NOT NULL,
  `main_html` LONGTEXT NOT NULL,
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`route`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `site_settings` (
  `setting_key` VARCHAR(64) NOT NULL,
  `setting_value` LONGTEXT NOT NULL,
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `leads` (
  `id` VARCHAR(128) NOT NULL,
  `source` VARCHAR(191) NOT NULL DEFAULT 'website-form',
  `name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL DEFAULT '',
  `phone` VARCHAR(64) NOT NULL DEFAULT '',
  `move_date` VARCHAR(64) NOT NULL DEFAULT '',
  `move_from` VARCHAR(255) NOT NULL DEFAULT '',
  `move_to` VARCHAR(255) NOT NULL DEFAULT '',
  `move_size` VARCHAR(128) NOT NULL DEFAULT '',
  `service_type` VARCHAR(128) NOT NULL DEFAULT '',
  `message` TEXT NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'new',
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_leads_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
