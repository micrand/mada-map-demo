<?php

namespace Tests\Feature;

use Tests\TestCase;

class MapPageTest extends TestCase
{
    public function test_map_page_is_available(): void
    {
        $this->get('/map')->assertOk()->assertSee('Mada Map Demo');
    }
}
