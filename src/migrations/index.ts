import * as migration_20261105_074825_initial from './20261105_074825_initial';
import * as migration_20261105_101518_localization from './20261105_101518_localization';
import * as migration_20261126_051813_cloudinary_object_key from './20261126_051813_cloudinary_object_key';
import * as migration_20261126_065233_brands_pages_faq_drop_italian from './20261126_065233_brands_pages_faq_drop_italian';
import * as migration_20261126_102419_order_returns from './20261126_102419_order_returns';
import * as migration_20261126_124606_home_reviews from './20261126_124606_home_reviews';
import * as migration_20261127_050857_users_google_id from './20261127_050857_users_google_id';
import * as migration_20261130_043605_add_italian from './20261130_043605_add_italian';

export const migrations = [
  {
    up: migration_20261105_074825_initial.up,
    down: migration_20261105_074825_initial.down,
    name: '20261105_074825_initial',
  },
  {
    up: migration_20261105_101518_localization.up,
    down: migration_20261105_101518_localization.down,
    name: '20261105_101518_localization',
  },
  {
    up: migration_20261126_051813_cloudinary_object_key.up,
    down: migration_20261126_051813_cloudinary_object_key.down,
    name: '20261126_051813_cloudinary_object_key',
  },
  {
    up: migration_20261126_065233_brands_pages_faq_drop_italian.up,
    down: migration_20261126_065233_brands_pages_faq_drop_italian.down,
    name: '20261126_065233_brands_pages_faq_drop_italian',
  },
  {
    up: migration_20261126_102419_order_returns.up,
    down: migration_20261126_102419_order_returns.down,
    name: '20261126_102419_order_returns',
  },
  {
    up: migration_20261126_124606_home_reviews.up,
    down: migration_20261126_124606_home_reviews.down,
    name: '20261126_124606_home_reviews',
  },
  {
    up: migration_20261127_050857_users_google_id.up,
    down: migration_20261127_050857_users_google_id.down,
    name: '20261127_050857_users_google_id',
  },
  {
    up: migration_20261130_043605_add_italian.up,
    down: migration_20261130_043605_add_italian.down,
    name: '20261130_043605_add_italian'
  },
];
