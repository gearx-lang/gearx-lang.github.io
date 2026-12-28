# 15. Complete Examples

## 15.1 Hello

`rotor.toml`:

```toml
[package]
name = "hello"
version = "0.1.0"

[build]
entry = "src/main.gex"
cc = "cc"
cflags = "-O2"
out = "build"
```

`src/main.gex`:

```gex
use std;

pub fn main() -> void ? std.IoE {
    std.print("hello, gear-x\n")?;
    return;
}
```

## 15.2 A Small Program with Modules, Errors, Surface, and Tests

`src/order.gex`:

```gex
use std.testing;

pub type Order struct {
    pub id: u32,
    pub qty: u16,
    pub price: u64,
}

pub type OrderE error {
    NotFound { id: u32 },
    BadTotal,
}

surface ArithToOrder: ArithE -> OrderE {
    Overflow => OrderE.BadTotal,
    DivZero => OrderE.BadTotal,
    NotFinite => OrderE.BadTotal,
}

fn line_total(o: lend Order) -> u64 ? ArithE {
    const q: u64 = widen(o.qty);
    return (o.price *? q)?;
}

pub fn total(list: []Order) -> u64 ? OrderE {
    var acc: u64 = 0;
    for o in list {
        const t = line_total(lend o)?(ArithToOrder);
        acc = (acc +? t)?(ArithToOrder);
    }
    return acc;
}

pub fn find(list: []Order, id: u32) -> Order ? OrderE {
    for o in list {
        if o.id == id {
            return o;
        }
    }
    return error OrderE.NotFound { id: id };
}

test "total of two orders" {
    const orders: [2]Order = [
        Order { id: 1, qty: 2, price: 1500 },
        Order { id: 2, qty: 1, price: 4200 },
    ];
    match total(orders[..]) {
        ok(t) => testing.expect(t == 7200)?,
        err(_) => testing.expect(false)?,
    }
}
```

`src/main.gex`:

```gex
use std;
use order;

pub type AppE error { NotFound, Internal }

surface OrderToApp: order.OrderE -> AppE {
    NotFound => AppE.NotFound,
    BadTotal => AppE.Internal,
}

surface IoToApp: std.IoE -> AppE {
    WriteFailed => AppE.Internal,
}

pub fn main() -> void ? AppE {
    const orders: [2]order.Order = [
        order.Order { id: 7, qty: 2, price: 15000 },
        order.Order { id: 9, qty: 1, price: 42000 },
    ];

    const sum = order.total(orders[..])?(OrderToApp);
    std.print("total: ")?(IoToApp);
    std.print_uint(sum)?(IoToApp);
    std.print("\n")?(IoToApp);

    const o = order.find(orders[..], 9)?(OrderToApp);
    const bulk: u8 = if o.qty > 1 { 1 } else { 0 };
    std.print("found id ")?(IoToApp);
    std.print_uint(widen(o.id))?(IoToApp);
    std.print(", bulk=")?(IoToApp);
    std.print_uint(widen(bulk))?(IoToApp);
    std.print("\n")?(IoToApp);
    return;
}
```

Expected output:

```text
total: 72000
found id 9, bulk=0
```
