namespace Nodes {
    type LookupPrototype<Name extends string> = (typeof globalThis) extends {[K in Name]: {prototype: infer T}} ? T : never;

    abstract class Node {
        public abstract toString(): string;
        public abstract toNode(): LookupPrototype<'Node'>;

        public static escape(text: string): string {
            return text.replace(/[&<>"]/g, match => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[match] ?? '');
        }
    }

    export class CommentNode extends Node {
        public constructor(private readonly text: string) {
            super();
        }
        public toNode(): LookupPrototype<'Comment'> {
            return document.createComment(this.text);
        }
        public toString(): string {
            return `<!-- ${Node.escape(this.text)} -->`
        }
    }

    abstract class Element<TagNames extends string = string> extends Node {
        public readonly children: (string | Node)[];
        public readonly attributes: {[key: string]: string} = Object.create(null);
        public constructor(public readonly name: TagNames,
                ...args: Element['children'] | [...Element['children'], Element['attributes']]
        ) {
            super();
            if(args.length && !(args.at(-1) instanceof Element || typeof(args.at(-1)) === 'string')) {
                this.children = args.slice(0, -1) as (typeof this)['children'];
                Object.assign(this.attributes, args.at(-1));
            } else {
                this.children = args as (typeof this)['children'];
            }
        }

        public toString(): string {
            const attrs = Object.entries(this.attributes).map(([k,v]) => ` ${k}="${Node.escape(v)}"`).join('');
            return this.children.length ? `<${this.name}${attrs}>${
                this.children.map(child => child instanceof Node ? child.toString() : Node.escape(child)).join('')
            }</${this.name}>` : `<${this.name}${attrs}/>`;
        }

        protected abstract toElement(): LookupPrototype<'Element'>;

        public toNode(): LookupPrototype<'Element'> {
            const element = document.createElementNS('http://www.w3.org/1998/Math/MathML', this.name);
            Object.entries(this.attributes).forEach(([key, value]) => element.setAttribute(key, value));
            element.replaceChildren(
                ...this.children.map(child => child instanceof Node ? child.toNode() : child)
            );
            return element;
        }
    }

    export class MathMLElement extends Element<keyof MathMLElementTagNameMap> {
        protected toElement(): LookupPrototype<'MathMLElement'> {
            return document.createElementNS('http://www.w3.org/1998/Math/MathML', this.name);
        }
    }

    export class HTMLElement extends Element<keyof HTMLElementTagNameMap> {
        protected toElement(): LookupPrototype<'HTMLElement'> {
            return document.createElement(this.name);
        }
    }
}
