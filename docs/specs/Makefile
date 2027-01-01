TEX = pdflatex -halt-on-error -interaction=nonstopmode

PDFS = scheme_1.pdf scheme_2.pdf scheme_3.pdf scheme_3_concurrent.pdf scheme_4.pdf scheme_full.pdf

all: $(PDFS)

%.pdf: %.tex scheme_body.tex scheme_header.tex scheme_general.tex scheme_syntax.tex scheme_library.tex scheme_limitations.tex scheme_concurrency.tex
	$(TEX) $<
	$(TEX) $<

clean:
	rm -f *.aux *.log *.out *.toc *.pdf
