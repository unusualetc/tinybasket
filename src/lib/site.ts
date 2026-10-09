import { siteConfig, type SiteConfig } from '../data/siteConfig';
import { navigationConfig, type NavigationItem } from '../data/navigation';
import { testimonialsData, type Testimonial } from '../data/testimonials';

export function getSiteConfig(): SiteConfig {
  return siteConfig;
}

export function getNavigation(): NavigationItem[] {
  return navigationConfig;
}

export function getTestimonials(): Testimonial[] {
  return testimonialsData;
}
