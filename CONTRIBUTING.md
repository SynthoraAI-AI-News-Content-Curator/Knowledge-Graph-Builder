# Contributing to Knowledge-Graph-Builder

Thank you for your interest in contributing to the Knowledge-Graph-Builder! This document provides guidelines and instructions for contributing.

## Code of Conduct

By participating in this project, you agree to maintain a respectful and inclusive environment for all contributors.

## How to Contribute

### Reporting Bugs

1. Check if the bug has already been reported in [Issues](https://github.com/SynthoraAI/Knowledge-Graph-Builder/issues)
2. If not, create a new issue with:
   - Clear, descriptive title
   - Detailed description of the problem
   - Steps to reproduce
   - Expected vs actual behavior
   - Environment details (OS, Node version, etc.)
   - Screenshots or logs if applicable

### Suggesting Enhancements

1. Check existing [Issues](https://github.com/SynthoraAI/Knowledge-Graph-Builder/issues) and [Discussions](https://github.com/SynthoraAI/Knowledge-Graph-Builder/discussions)
2. Create a new issue with:
   - Clear, descriptive title
   - Detailed description of the enhancement
   - Use cases and benefits
   - Possible implementation approach

### Pull Requests

1. **Fork the repository**

2. **Clone your fork**
   ```bash
   git clone https://github.com/YOUR_USERNAME/Knowledge-Graph-Builder.git
   cd Knowledge-Graph-Builder
   ```

3. **Create a branch**
   ```bash
   git checkout -b feature/your-feature-name
   # or
   git checkout -b fix/your-bug-fix
   ```

4. **Install dependencies**
   ```bash
   npm install
   cd ml-models && pip install -r requirements.txt
   ```

5. **Make your changes**
   - Follow the code style guidelines (see below)
   - Add tests for new features
   - Update documentation as needed

6. **Run tests**
   ```bash
   npm test
   npm run lint
   npm run typecheck
   ```

7. **Commit your changes**
   ```bash
   git add .
   git commit -m "feat: add amazing feature"
   ```

   Follow [Conventional Commits](https://www.conventionalcommits.org/):
   - `feat:` - New feature
   - `fix:` - Bug fix
   - `docs:` - Documentation changes
   - `style:` - Code style changes (formatting, etc.)
   - `refactor:` - Code refactoring
   - `test:` - Adding or updating tests
   - `chore:` - Maintenance tasks

8. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```

9. **Create a Pull Request**
   - Go to the original repository
   - Click "New Pull Request"
   - Select your branch
   - Fill in the PR template
   - Link related issues

## Development Setup

### Prerequisites

- Node.js >= 18.x
- Python >= 3.11
- Docker & Docker Compose
- Neo4j >= 5.x
- MongoDB >= 7.x
- Redis >= 7.x

### Environment Setup

1. Copy environment template:
   ```bash
   cp .env.example .env
   ```

2. Configure environment variables in `.env`

3. Start services with Docker:
   ```bash
   docker-compose up -d
   ```

4. Run development server:
   ```bash
   npm run dev
   ```

## Code Style Guidelines

### TypeScript

- Use TypeScript strict mode
- Follow ESLint configuration
- Use Prettier for formatting
- Prefer interfaces over types for object shapes
- Use async/await over promises
- Add JSDoc comments for public APIs

Example:
```typescript
/**
 * Extract entities from text
 * @param text - Input text to analyze
 * @param useAI - Whether to use AI models
 * @returns Extraction result with entities
 */
public async extract(text: string, useAI: boolean = true): Promise<ExtractionResult> {
  // Implementation
}
```

### Python

- Follow PEP 8 style guide
- Use type hints
- Add docstrings for functions and classes
- Use Black for formatting
- Use pytest for testing

Example:
```python
def train_model(
    model_name: str,
    data_path: str,
    output_dir: str,
    epochs: int = 10,
) -> Dict[str, float]:
    """
    Train entity extraction model.

    Args:
        model_name: Base model identifier
        data_path: Path to training data
        output_dir: Output directory for model
        epochs: Number of training epochs

    Returns:
        Dictionary with evaluation metrics
    """
    # Implementation
```

## Testing

### TypeScript Tests

```bash
# Unit tests
npm run test:unit

# Integration tests
npm run test:integration

# All tests with coverage
npm test
```

### Python Tests

```bash
cd ml-models
pytest tests/ -v --cov
```

### Test Coverage

- Maintain >80% code coverage
- Add tests for all new features
- Update tests when modifying existing code

## Documentation

- Update README.md for major changes
- Update API documentation in `docs/API.md`
- Add JSDoc/docstrings for new code
- Include examples in documentation

## Commit Messages

Good commit messages:
```
feat(entity-extractor): add support for custom entity types
fix(graph-service): resolve memory leak in batch processing
docs(api): update GraphQL schema documentation
test(relationship-detector): add tests for pattern matching
```

Bad commit messages:
```
update stuff
fix bug
WIP
asdf
```

## Pull Request Guidelines

### PR Title

Follow the same format as commit messages:
```
feat(scope): description
fix(scope): description
docs(scope): description
```

### PR Description

Include:
- **What**: What changes were made
- **Why**: Why these changes were needed
- **How**: How the changes were implemented
- **Testing**: How the changes were tested
- **Screenshots**: For UI changes
- **Breaking Changes**: If any
- **Related Issues**: Link to related issues

### PR Checklist

- [ ] Code follows style guidelines
- [ ] Tests added/updated
- [ ] All tests passing
- [ ] Documentation updated
- [ ] No console errors/warnings
- [ ] Commit messages follow convention
- [ ] Branch is up to date with main

## Review Process

1. At least one maintainer approval required
2. All CI checks must pass
3. Code review feedback must be addressed
4. Merge conflicts must be resolved

## Getting Help

- **GitHub Issues**: Bug reports and feature requests
- **GitHub Discussions**: Questions and general discussions
- **Slack**: [#knowledge-graph](https://synthoraai.slack.com/channels/knowledge-graph)
- **Email**: hoangson091104@gmail.com

## Recognition

Contributors will be:
- Listed in README.md
- Credited in release notes
- Invited to contributor meetings

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to Knowledge-Graph-Builder! 🎉
