# 13. Grammar (EBNF)

Notasi: `{ x }` nol atau lebih, `[ x ]` opsional, `|` pilihan, `"x"` token literal.

```ebnf
(* ===== file ===== *)
file          = { use_decl } { item } ;
use_decl      = "use" mod_path ";" ;
mod_path      = IDENT { "." IDENT } ;
item          = [ "pub" ] decl | test_decl | domain_block | inject_block ;   (* tanpa "pub" = privat (§4) *)
inject_block   = "Inject" ":" IDENT "{" { [ "pub" ] fn_decl } "}" ;
decl          = fn_decl | type_decl | immune_decl | surface_decl ;

(* ===== deklarasi ===== *)
fn_decl       = "fn" IDENT "(" [ params ] ")" "->" ret_type block ;
params        = ( self_param | param ) { "," param } [ "," ] ;
self_param    = "self" ":" "lend" [ "mut" ] ;   (* hanya fungsi di inject_block; "self" = keyword penerima, §2.2 *)
param         = IDENT ":" [ "lend" [ "mut" ] ] type ;
ret_type      = type [ "?" path ] ;

type_decl     = "type" IDENT ( struct_def | enum_def | union_def | error_def ) ;
struct_def    = "struct" [ "align" "(" INT ")" ] "{" [ field { "," field } [ "," ] ] "}" ;   (* daftar kosong ditolak checker (E0421); align ditolak di v0.0.2 (E0290) *)
field         = [ "pub" ] IDENT ":" type ;
enum_def      = "enum" "{" IDENT { "," IDENT } [ "," ] "}" ;
union_def     = "union" "{" [ variant { "," variant } [ "," ] ] "}" ;   (* daftar kosong ditolak checker (E0421), RFC-011 *)
variant       = IDENT ":" type ;
error_def     = "error" "{" [ err_variant { "," err_variant } [ "," ] ] "}" ;   (* daftar kosong diteruskan ke checker: E0421, RFC-012 *)
err_variant   = IDENT [ "{" pfield { "," pfield } [ "," ] "}" ] ;
pfield        = IDENT ":" type ;

immune_decl   = "immune" IDENT ":" type "=" expr ";" ;
test_decl     = "test" STRING block ;

domain_block  = "#" "[" IDENT "]" "{" ... "}" ;   (* "#" langsung menempel pada "[" (§2.4). Di v0.1 seluruh blok ditolak (§11.5):
                                                    blueprint, cpu, os = E0290; nama lain = E0201 *)
surface_decl  = "surface" IDENT ":" path "->" path
                "{" surface_arm { "," surface_arm } [ "," ] "}" ;
surface_arm   = IDENT "=>" path ;

(* ===== tipe ===== *)
type          = path                         (* primitif, uN, atau tipe bernama *)
              | "[" INT "]" type
              | "[" "]" type
              | "void" | "never" ;
path          = IDENT { "." IDENT } ;

(* ===== statement ===== *)
block         = "{" { stmt } "}" ;
stmt          = binding | assign | call_stmt | return_stmt
              | if_stmt | match_expr | loop_stmt | while_stmt | for_stmt
              | break_stmt | continue_stmt | panic_stmt | block ;
binding       = ( "const" | "var" ) IDENT [ ":" type ] "=" expr ";" ;
assign        = place [ "?" [ "(" path ")" ] ] "=" expr ";" ;
place         = IDENT { "." IDENT | "[" expr "]" } ;
call_stmt     = postfix_expr ";" ;            (* wajib berakhir dengan panggilan *)
return_stmt   = "return" [ expr | "error" err_value ] ";" ;
err_value     = path [ "{" [ field_inits ] "}" ] | IDENT ;   (* "{ }" kosong diteruskan ke checker: E0430, RFC-012 *)
panic_stmt    = "panic" "(" expr ")" ";" ;
if_stmt       = "if" expr block { "else" "if" expr block } [ "else" block ] ;
loop_stmt     = [ IDENT ":" ] "loop" block ;
while_stmt    = [ IDENT ":" ] "while" expr block ;
for_stmt      = [ IDENT ":" ] "for" for_bind "in" ( range | expr ) block ;
for_bind      = ( IDENT | "_" ) [ ":" type ] ;
range         = expr ".." expr ;
break_stmt    = "break" [ IDENT ] ";" ;
continue_stmt = "continue" [ IDENT ] ";" ;

(* ===== ekspresi ===== *)
expr          = or_expr ;
or_expr       = and_expr { "or" and_expr } ;
and_expr      = cmp_expr { "and" cmp_expr } ;
cmp_expr      = bor_expr [ cmp_op bor_expr ] ;
cmp_op        = "==" | "!=" | "<" | "<=" | ">" | ">=" ;
bor_expr      = bxor_expr { "|" bxor_expr } ;
bxor_expr     = band_expr { "^" band_expr } ;
band_expr     = shift_expr { "&" shift_expr } ;
              (* a & b | c, dan campuran serupa tanpa tanda kurung, ditolak dengan E0523 (§6.4) *)
shift_expr    = add_expr { ( "<<" | ">>" ) add_expr } ;
add_expr      = mul_expr { add_op mul_expr } ;
add_op        = "+%" | "+|" | "+?" | "+~" | "-%" | "-|" | "-?" | "-~" ;
mul_expr      = unary_expr { mul_op unary_expr } ;
mul_op        = "*%" | "*|" | "*?" | "*~" | "/?" | "%?" | "/~" ;
unary_expr    = ( "-?" | "-%" | "~" | "not" ) unary_expr | postfix_expr ;
postfix_expr  = primary { call_args | "." IDENT | "[" index "]" | try_op } ;
call_args     = "(" [ arg { "," arg } [ "," ] ] ")" ;
arg           = [ "lend" [ "mut" ] ] expr ;
index         = expr | [ expr ] ".." [ expr ] ;
try_op        = "?" [ "(" path ")" ] ;
primary       = literal | path | "(" expr ")"
              | struct_lit | array_lit
              | if_expr | match_expr | mut_call ;
mut_call      = "mut" postfix_expr ;   (* postfix_expr MUST berakhir pada panggilan place "." IDENT call_args, §4.7 *)
struct_lit    = path "{" field_inits "}" ;
field_inits   = IDENT ":" expr { "," IDENT ":" expr } [ "," ] ;
array_lit     = "[" expr { "," expr } [ "," ] "]" ;
if_expr       = "if" expr "{" expr "}" "else" "{" expr "}" ;
match_expr    = "match" expr "{" arm { "," arm } [ "," ] "}" ;
arm           = pattern "=>" ( expr | block ) ;
pattern       = IDENT [ "(" ( IDENT | "_" ) ")" | "{" [ field_pat { "," field_pat } [ "," ] ] "}" ] ;
              (* ok(v) dan err(e) pada hasil T ? E adalah bentuk ini; ok/err bukan keyword, checker memutuskan dari tipe subjek *)
field_pat     = IDENT ":" ( IDENT | "_" ) ;   (* RFC-012: pola varian error berdata; bentuk dan jumlah field diperiksa checker (E0613, E0430);
                                                 bentuk singkat "IDENT" tanpa ":" dan nilai literal = E0201 *)
literal       = INT | NEG_INT | FLOAT | NEG_FLOAT | CHAR | STRING | "true" | "false" ;
```

Catatan untuk parser:

- `call_stmt` dan `assign` dibedakan dengan melihat token `=` setelah place.
- `if` di posisi ekspresi (setelah `=`, di argumen, di arm) diparse sebagai `if_expr`; di posisi statement sebagai `if_stmt`.
- `match` di posisi statement adalah match-statement (§10.6).
- Kata cadangan penuh (§2.3) di posisi mana pun → `E0290`.
