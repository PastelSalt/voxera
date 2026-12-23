<?php

return [
    // Disk for uploads and exports: `local`, or `s3` where the API runs on more than one machine or loses its own disk.
    'disk' => env('VOXERA_DISK', 'local'),

    // Off lets an account create surveys without proving its email address, for a host that cannot send email.
    'require_email_verification' => (bool) env('VOXERA_REQUIRE_EMAIL_VERIFICATION', true),

    'attachment_max_bytes' => 10 * 1024 * 1024,

    // Addresses of the load balancer in front of the API (`*` on managed hosts), so limits see the visitor.
    'trusted_proxies' => env('TRUSTED_PROXIES'),

    // Total size of the files participants may upload to one assessment.
    'attachment_quota_bytes' => (int) env('VOXERA_ATTACHMENT_QUOTA_MB', 500) * 1048576,
];
