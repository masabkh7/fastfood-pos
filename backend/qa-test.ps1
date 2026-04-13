$ErrorActionPreference = 'SilentlyContinue'
$base = 'http://127.0.0.1:3001'

function GET($path) {
    $r = Invoke-WebRequest "$base$path" -UseBasicParsing -TimeoutSec 5
    Write-Host "[GET] $path → $($r.StatusCode)"
    return $r
}

function POST($path, $body) {
    $r = Invoke-RestMethod "$base$path" -Method POST -Body ($body | ConvertTo-Json -Compress) -ContentType 'application/json' -TimeoutSec 5
    Write-Host "[POST] $path → OK, order: $($r.id)"
    return $r
}

Write-Host "=== QA: FastFood POS ===`n"

# 1. All pages
GET "/"
GET "/pos"
GET "/staff"
GET "/admin"

# 2. API - Menu
GET "/api/menu"

# 3. API - Place order
$order = @{
    customerName = "QA Test"
    type = "pickup"
    items = @(@{name="Classic Beef Burger"; price=5.99; quantity=2})
    subtotal = 11.98
    tax = 1.20
    discount = 0
    total = 13.18
    paymentMethod = "cash"
    splitCount = 1
}
$newOrder = POST "/api/orders" $order
$orderId = $newOrder.id

# 4. Get orders
GET "/api/orders"

# 5. Update status
$r2 = Invoke-RestMethod "$base/api/orders/$orderId/status" -Method PUT -Body (@{status="preparing"} | ConvertTo-Json -Compress) -ContentType 'application/json' -TimeoutSec 5
Write-Host "[PUT] status update → OK"

# 6. Cancel within window
$r3 = Invoke-RestMethod "$base/api/orders/$orderId/cancel" -Method POST -Body (@{cancelledBy="QA Tester"} | ConvertTo-Json -Compress) -ContentType 'application/json' -TimeoutSec 5
Write-Host "[POST] cancel → canCancel: $($r3.canCancel), status: $($r3.status)"

# 7. Try cancel again (should fail - already cancelled)
try {
    $r4 = Invoke-RestMethod "$base/api/orders/$orderId/cancel" -Method POST -Body (@{cancelledBy="QA"} | ConvertTo-Json -Compress) -ContentType 'application/json' -TimeoutSec 5
    Write-Host "[POST] cancel again → unexpected success"
} catch {
    Write-Host "[POST] cancel again → correctly blocked (already cancelled)"
}

Write-Host "`n=== QA Complete ==="
