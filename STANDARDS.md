The following set the standards for quality in this repository. This addresses both architectural design and code quality.

# Code Quality

1. Prioritize short concise code over long repetitive or duplicative code.
2. Avoid casting types with "as $TYPE" where possible. The need to cast to a type is indicative of issues with the code. There are some exceptions.
3. Avoid excessive exports. If nothing outside of the declaring file needs the export, do not export it. Exceptions would be library public interfaces and their types.
4. Doc blocks should be short, concise and direct. They should address the what and why of the code they are documenting.

# Test Quality

1. Don't write tests to perform validations that the types are explicitly written to enforce. As long as the types pass, the tests are just redundant. Exceptions for this would be wherever the types are being cast and we need to test that the types are accurate.