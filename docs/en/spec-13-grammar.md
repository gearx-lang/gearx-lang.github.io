# 13. Grammar (EBNF)

Notation: `{ x }` zero or more, `[ x ]` optional, `|` choice, `"x"` literal token.

```ebnf
(* ===== file ===== *)
file          = { use_decl } { item } ;
use_decl      = "use" mod_path ";" ;
mod_path      = IDENT { "." IDENT } ;
item          = [ "pub" ] decl | test_decl | domain_block | inject_block ;   (* without "pub" = private (§4) *)
inject_block   = "Inject" ":" IDENT "{" { [ "pub" ] fn_decl } "}" ;
decl          = fn_decl | type_decl | immune_decl | surface_decl ;

(* ===== declarations ===== *)
fn_decl       = "fn" IDENT "(" [ params ] ")" "->" ret_type block ;
params        = ( self_param | param ) { "," param } [ "," ] ;
self_param    = "self" ":" "lend" [ "mut" ] ;   (* only functions in inject_block; "self" = receiver keyword, §2.2 *)
param         = IDENT ":" [ "lend" [ "mut" ] ] type ;
ret_type      = type [ "?" path ] ;

type_decl     = "type" IDENT ( struct_def | enum_def | union_def | error_def ) ;
struct_def    = "struct" [ "align" "(" INT ")" ] "{" [ field { "," field } [ "," ] ] "}" ;   (* empty list rejected by checker (E0421); align rejected in v0.0.2 (E0290) *)
field         = [ "pub" ] IDENT ":" type ;
enum_def      = "enum" "{" IDENT { "," IDENT } [ "," ] "}" ;
union_def     = "union" "{" [ variant { "," variant } [ "," ] ] "}" ;   (* empty list rejected by checker (E0421), RFC-011 *)
variant       = IDENT ":" type ;
error_def     = "error" "{" [ err_variant { "," err_variant } [ "," ] ] "}" ;   (* empty list passed to checker: E0421, RFC-012 *)
err_variant   = IDENT [ "{" pfield { "," pfield } [ "," ] "}" ] ;
pfield        = IDENT ":" type ;

immune_decl   = "immune" IDENT ":" type "=" expr ";" ;
test_decl     = "test" STRING block ;

domain_block  = "#" "[" IDENT "]" "{" ... "}" ;   (* "#" is directly attached to "[" (§2.4). In v0.1 the entire block is rejected (§11.5):
                                                    blueprint, cpu, os = E0290; other names = E0201 *)
surface_decl  = "surface" IDENT ":" path "->" path
                "{" surface_arm { "," surface_arm } [ "," ] "}" ;
surface_arm   = IDENT "=>" path ;

(* ===== types ===== *)
type          = path                         (* primitive, uN, or named type *)
              | "[" INT "]" type
              | "[" "]" type
              | "void" | "never" ;
path          = IDENT { "." IDENT } ;

(* ===== statements ===== *)
block         = "{" { stmt } "}" ;
stmt          = binding | assign | call_stmt | return_stmt
              | if_stmt | match_expr | loop_stmt | while_stmt | for_stmt
              | break_stmt | continue_stmt | panic_stmt | block ;
binding       = ( "const" | "var" ) IDENT [ ":" type ] "=" expr ";" ;
assign        = place [ "?" [ "(" path ")" ] ] "=" expr ";" ;
place         = IDENT { "." IDENT | "[" expr "]" } ;
call_stmt     = postfix_expr ";" ;            (* MUST end with a call *)
return_stmt   = "return" [ expr | "error" err_value ] ";" ;
err_value     = path [ "{" [ field_inits ] "}" ] | IDENT ;   (* empty "{ }" passed to checker: E0430, RFC-012 *)
panic_stmt    = "panic" "(" expr ")" ";" ;
if_stmt       = "if" expr block { "else" "if" expr block } [ "else" block ] ;
loop_stmt     = [ IDENT ":" ] "loop" block ;
while_stmt    = [ IDENT ":" ] "while" expr block ;
for_stmt      = [ IDENT ":" ] "for" for_bind "in" ( range | expr ) block ;
for_bind      = ( IDENT | "_" ) [ ":" type ] ;
range         = expr ".." expr ;
break_stmt    = "break" [ IDENT ] ";" ;
continue_stmt = "continue" [ IDENT ] ";" ;

(* ===== expressions ===== *)
expr          = or_expr ;
or_expr       = and_expr { "or" and_expr } ;
and_expr      = cmp_expr { "and" cmp_expr } ;
cmp_expr      = bor_expr [ cmp_op bor_expr ] ;
cmp_op        = "==" | "!=" | "<" | "<=" | ">" | ">=" ;
bor_expr      = bxor_expr { "|" bxor_expr } ;
bxor_expr     = band_expr { "^" band_expr } ;
band_expr     = shift_expr { "&" shift_expr } ;
              (* a & b | c, and similar mixtures without parentheses, rejected with E0523 (§6.4) *)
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
mut_call      = "mut" postfix_expr ;   (* postfix_expr MUST end with a call place "." IDENT call_args, §4.7 *)
struct_lit    = path "{" field_inits "}" ;
field_inits   = IDENT ":" expr { "," IDENT ":" expr } [ "," ] ;
array_lit     = "[" expr { "," expr } [ "," ] "]" ;
if_expr       = "if" expr "{" expr "}" "else" "{" expr "}" ;
match_expr    = "match" expr "{" arm { "," arm } [ "," ] "}" ;
arm           = pattern "=>" ( expr | block ) ;
pattern       = IDENT [ "(" ( IDENT | "_" ) ")" | "{" [ field_pat { "," field_pat } [ "," ] ] "}" ] ;
              (* ok(v) and err(e) on result T ? E are this form; ok/err are not keywords, the checker decides from the subject type *)
field_pat     = IDENT ":" ( IDENT | "_" ) ;   (* RFC-012: data-carrying error variant pattern; form and number of fields checked by the checker (E0613, E0430);
                                                 short form "IDENT" without ":" and literal values = E0201 *)
literal       = INT | NEG_INT | FLOAT | NEG_FLOAT | CHAR | STRING | "true" | "false" ;
```

Notes for the parser:

- `call_stmt` and `assign` are distinguished by looking at the `=` token after place.
- `if` in expression position (after `=`, in arguments, in arms) is parsed as `if_expr`; in statement position as `if_stmt`.
- `match` in statement position is a match-statement (§10.6).
- Full reserved words (§2.3) in any position → `E0290`.
