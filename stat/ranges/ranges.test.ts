namespace $ {
	$mol_test({

		'months chart is built from Months series'() {

			const month = 60 * 60 * 24 * 31
			const ranges = $giper_baza_stat_ranges.make({})

			ranges.Series( 'Months' ).values( Array.from( { length: 12 }, ( _, i )=> ( i + 1 ) * month ) )

			$mol_assert_equal( ranges.series().slice( -10 ), Array.from( { length: 10 }, ()=> 1 ) )

		},

	})
}
