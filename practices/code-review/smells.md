# Smells

- **Mysterious Name** is a function, variable or type whose name does not reveal what it does or holds.
- **Duplicated Code** is the same logic shape appearing in more than one place in the scope.
- **Feature Envy** is a method that reaches into another object's data more than its own.
- **Data Clumps** are the same few fields or parameters that keep travelling together.
- **Primitive Obsession** is a primitive or string standing in for a domain concept that deserves its own type.
- **Repeated Switches** are the same `switch` or `if` cascade on the same type recurring across the scope.
- **Shotgun Surgery** is one logical change forcing scattered edits across many files in the scope.
- **Divergent Change** is one file or module edited for several unrelated reasons.
- **Speculative Generality** is abstraction, parameters or hooks added for needs the spec does not have.
- **Message Chains** are long `a.b().c().d()` navigation that the caller should not depend on.
- **Middle Man** is a class or function that mostly delegates onward.
- **Refused Bequest** is a subclass or implementer that ignores or overrides most of what it inherits.
