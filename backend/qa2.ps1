$ErrorActionPreference = 'SilentlyContinue'
$base = 'http://127.0.0.1:3001'

Write-Host "=== QA: Database State Check ===`n"

# Get all orders
$orders = Invoke-RestMethod "$base/api/orders" -UseBasicParsing -TimeoutSec 5

# Show last 5 orders
Write-Host "Recent Orders:"
$orders | Select-Object -Last 5 | ForEach-Object {
    $_.items = $_.items | ConvertTo-Json -Compress
}
$orders | Select-Object -Last 5 | Format-Table id, customerName, status, total, createdAt -AutoSize

# Show cancelled orders
$cancelled = $orders | Where-Object { $_.status -eq 'cancelled' }
Write-Host "`nCancelled Orders: $($cancelled.Count)"
$cancelled | Format-Table id, customerName, status -AutoSize

# Test cancel window logic
Write-Host "`n=== Cancel Window Test ==="
$pending = $orders | Where-Object { $_.status -eq 'pending' } | Select-Object -First 1
if ($pending) {
    $created = [DateTime]::Parse($pending.createdAt)
    $age = (Get-Date) - $created
    Write-Host "Order: $($pending.id)"
    Write-Host "Created: $created"
    Write-Host "Age: $([math]::Round($age.TotalSeconds, 1)) seconds"
    Write-Host "Cancelable: $($age.TotalSeconds -lt 120)"

    $cancelTest = Invoke-RestMethod "$base/api/orders/$($pending.id)/cancel" -Method POST -Body (@{cancelledBy='QA Final'} | ConvertTo-Json -Compress) -ContentType 'application/json' -TimeoutSec 5
    Write-Host "Cancel result: status=$($cancelTest.status), canCancel=$($cancelTest.canCancel)"
}

Write-Host "`n=== QA Complete ==="
