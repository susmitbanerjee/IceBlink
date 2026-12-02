//! No Studio API handler can be written without an AuthedPrincipal: ApiRoutes refuses one that
//! doesn't take it first, and nothing outside the extractor can make one.

#[test]
fn api_handlers_must_take_the_signed_in_principal_first() {
    let cases = trybuild::TestCases::new();
    cases.pass("tests/ui/with_principal.rs");
    cases.compile_fail("tests/ui/without_principal.rs");
    cases.compile_fail("tests/ui/principal_not_first.rs");
    cases.compile_fail("tests/ui/forged_principal.rs");
}
