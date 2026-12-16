/// (c) Trin Wasinger 2026
class Tokenizer implements Iterator<Tokenizer.Token, void, Tokenizer.Actions | undefined>, Iterable<Tokenizer.Token, void, Tokenizer.Actions | undefined> {
    constructor(private readonly text: string, private actions: Tokenizer.Actions, private pos: number = 0) {}

    next(actions?: Tokenizer.Actions): IteratorResult<Tokenizer.Token> {
        const [token, pos] = this.tokenize(actions);
        this.seek(pos);
        return token != null ? {done: false, value: token} : {done: true, value: null};
    }

    private tokenize(actions?: Tokenizer.Actions): [Tokenizer.Token | null, number] {
        let match;
        loop: for(let pos = this.pos; pos < this.text.length; pos++) {
            for(const [name, [pattern, callback = (token: Tokenizer.Token) => token]] of Object.entries(Object.assign(Object.create(null) as object, actions ?? this.actions))) {
                if(match = this.text.match(Object.assign(new RegExp(pattern.source, [...new Set(['y', ...pattern.flags])].join('')), {lastIndex: pos}))) {
                    if(!match.length) {
                        throw new Error(`Pattern '${name}' matched empty string`);
                    }
                    
                    const token = callback(new Tokenizer.Token(name, match, pos));
                    if(token != null) {
                        return [token, pos + match[0].length];
                    } else {
                        pos += match[0].length - 1;
                        continue loop;
                    }
                }
            }
            throw new Error(`Unexpected character '${this.text[pos]}' at position ${pos}`);
        }
        return [null, this.text.length];
    }

    [Symbol.iterator](): Iterator<Tokenizer.Token, void, Tokenizer.Actions | undefined> {
        return this;
    }

    get [Symbol.toStringTag]() {
        return this.constructor.name;
    }

    #last?: [Tokenizer.Token | null, number]

    peek(filter: (token: Tokenizer.Token | null) => boolean = token => token != null, actions?: Tokenizer.Actions): Tokenizer.Token | null {
        const [token, _] = this.#last = this.tokenize(actions);
        if(filter(token)) {
            return token;
        }
        return null;
    }

    commit(): Tokenizer.Token | null {
        if(this.#last) {
            const [token, pos] = this.#last;
            this.seek(pos);
            this.#last = undefined;
            return token;
        } else {
            throw new Error('Nothing to commit!');
        }
    }

    accept(filter: (token: Tokenizer.Token | null) => boolean = token => token != null, actions?: Tokenizer.Actions): Tokenizer.Token | null {
        const [token, pos] = this.tokenize(actions);
        if(filter(token)) {
            this.seek(pos);
            return token;
        }
        return null;
    }

    expect(filter: (token: Tokenizer.Token | null) => boolean = token => token != null, actions?: Tokenizer.Actions): Tokenizer.Token | null | never {
        const [token, pos] = this.tokenize(actions);
        if(filter(token)) {
            this.seek(pos);
            return token;
        }
        throw new Error(`Unexpected token '${token?.name ?? 'EOF'}' at position ${token?.pos ?? pos}`);
    }

    tee(): Tokenizer {
        return new Tokenizer(this.text, this.actions, this.pos);
    }

    seek(pos: number) {
        this.pos = pos;
    }
}

namespace Tokenizer {
    export type Actions = {[name: string]: [pattern: RegExp, callback?: (token: Token) => (Token | null | undefined)]};

    export class Token {
        public constructor(public readonly name: string, public readonly match: RegExpMatchArray, public readonly pos: number) {}
        public get length() {return this.match[0].length};
    }
}
