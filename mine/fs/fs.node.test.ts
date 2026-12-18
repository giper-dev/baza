namespace $ {
	$mol_test({
		'Both mirrors reclaim adjacent gaps after payload deletion and reuse'() {
			const dir = $node.fs.mkdtempSync( $node.path.join( $node.os.tmpdir(), 'baza-tail-' ) )
			try {
				const files = [ 'yin', 'yan' ].map( name => $mol_file.absolute( $node.path.join( dir, name ) ) )
				const store = new $giper_baza_mine_fs_yym([ files[0], files[1] ])
				const mine = $giper_baza_mine_fs.make({ store: ()=> store })
				const chunks = [ 1, 2, 3 ].map( value => {
					const sand = $giper_baza_unit_sand.make( 100 )
					sand.ball( new Uint8Array( 100 ).fill( value ) )
					return sand
				} )
				const seal = $giper_baza_unit_seal.make( 1, false )
				mine.units_save({ ins: [ ...chunks, seal ], del: [] })

				const prefix = 24 + seal.byteLength
				const original = $node.fs.readFileSync( files[0].path() )
				$mol_assert_equal( original.length, prefix + 3 * ( chunks[0].byteLength + 100 ) )
				mine.units_save({ ins: [], del: [ chunks[0] ] })
				const replacement = $giper_baza_unit_sand.make( 1 )
				mine.units_save({ ins: [ replacement ], del: chunks.slice( 1 ) })

				for( const file of files ) {
					const data = $node.fs.readFileSync( file.path() )
					$mol_assert_equal( [ ...data ], [ ...original.subarray( 0, 24 ), ...seal.asArray(), ...replacement.asArray() ] )
				}
			} finally {
				$node.fs.rmSync( dir, { recursive: true, force: true } )
			}
		},
	})
}
