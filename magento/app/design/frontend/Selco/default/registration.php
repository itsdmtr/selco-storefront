<?php
/**
 * Selco default storefront theme (Hyvä child theme).
 * Parent: Hyva/default-csp – see docs/decisions/0003-hyva-csp-parent-theme.md
 */
declare(strict_types=1);

use Magento\Framework\Component\ComponentRegistrar;

ComponentRegistrar::register(ComponentRegistrar::THEME, 'frontend/Selco/default', __DIR__);
