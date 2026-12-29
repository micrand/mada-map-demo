<?php

use App\Http\Controllers\MadaMapController;
use Illuminate\Support\Facades\Route;

Route::get('/map', MadaMapController::class)->name('mada-map.index');
