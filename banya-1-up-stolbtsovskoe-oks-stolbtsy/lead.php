<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

// Заполните при переносе на белорусский хостинг:
$BOT_TOKEN = '';
$CHAT_ID   = '';

$raw = file_get_contents('php://input');
$data = json_decode($raw ?: '', true) ?: $_POST;

$name  = trim((string)($data['name'] ?? ''));
$phone = trim((string)($data['phone'] ?? ''));
$note  = trim((string)($data['note'] ?? ''));

if ($name === '' || mb_strlen(preg_replace('/\D+/', '', $phone)) < 12) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Некорректные имя или телефон']);
    exit;
}

if ($BOT_TOKEN === '' || $CHAT_ID === '') {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Не заданы BOT_TOKEN и CHAT_ID в lead.php']);
    exit;
}

$text = "Новая заявка — Баня № 1 (Столбцы)\n"
      . "Имя: {$name}\n"
      . "Телефон: {$phone}\n"
      . "Детали: " . ($note !== '' ? $note : '—');

$ch = curl_init("https://api.telegram.org/bot{$BOT_TOKEN}/sendMessage");
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 10,
    CURLOPT_POSTFIELDS => [
        'chat_id' => $CHAT_ID,
        'text' => $text,
    ],
]);
$res = curl_exec($ch);
$code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

echo json_encode(['ok' => ($res !== false && $code >= 200 && $code < 300)]);
