<?php

namespace App\Enums;

enum ParticipationMode: string
{
    case Identified = 'identified';
    case AnonymousVisibleMembership = 'anonymous_visible_membership';
    case FullyAnonymous = 'fully_anonymous';
}
