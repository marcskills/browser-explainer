# How to explain nodes

Read this file when the page explains a process: a pipeline, a script, a chain of functions, a workflow with people and services.

A **node** is one unit of the process that receives something and gives something: a function, a script, a pipeline column, a model call, an API call, a person's action.

## The rule

For each node, always state the **input**, the **process** and the **output**, in this order. A node without an input or an output is not explained.

| Part | What to write |
|---|---|
| Name and who | The name of the node, who or what runs it (a `.tag`: code, model, person, service), and where it is (`file.py: function`). |
| Input | Each value that the node reads. For each: its name as in the code, its shape (text, list of rows, JSON, a folder of files), the node it comes from, and one example value. |
| Process | What the node does between input and output: numbered steps or short pseudocode. One action per step. Show each branch (if, else) and each loop. Use the real names from the code. |
| Output | Each value that the node returns or writes. For each: its name, its shape, where it goes (the next node, a file path), and one example value. |
| If it fails | What happens on an error: the run stops, the node retries, or the node records the failure and continues. Write "no special handling" if that is the fact. |

Add **side effects** to Output when the node writes files, calls a service, or changes stored state.

## The chain

1. Start with one figure of the whole chain. One box for each node. Write the name of the data on each arrow.
2. The name on an arrow must be the same as the output name of the node before it and the input name of the node after it. Use the same name in the figure, the node cards and the text.
3. Then give one node card for each box, in the same order as the figure.
4. Follow one example through every node: the output example of a node is the input example of the next node.

## Pseudocode

- Put it in a code block (always dark), at most 15 lines for one node.
- Use the real function and variable names, so the reader can find them in the code.
- Leave out logging, argument parsing and error text. Write `...` for a part that you leave out.
- Add a short comment where a line does something that is not clear from its name.

## Markup

```html
<section class="node-card" id="n-facts">
  <header><b>facts</b> <span class="tag gray">code</span> <code>generate.py: make_facts</code></header>
  <div class="io"><span>Input</span><div>…</div></div>
  <div class="io"><span>Process</span><div>…</div></div>
  <div class="io"><span>Output</span><div>…</div></div>
  <div class="io"><span>If it fails</span><div>…</div></div>
</section>
```

The labels are free text: use "Reads" and "Writes", or add a row "Side effects", when that is clearer.
