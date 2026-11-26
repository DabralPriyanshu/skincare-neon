import * as migration_20261105_074825_initial from './20261105_074825_initial';
import * as migration_20261105_101518_localization from './20261105_101518_localization';
import * as migration_20261126_051813_cloudinary_object_key from './20261126_051813_cloudinary_object_key';
import * as migration_20261126_065233_brands_pages_faq_drop_italian from './20261126_065233_brands_pages_faq_drop_italian';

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
    name: '20261126_065233_brands_pages_faq_drop_italian'
  },
];
