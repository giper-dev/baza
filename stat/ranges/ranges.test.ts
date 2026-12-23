namespace $ {
	$mol_test({

		'months chart is built from Months series'() {

			const month = 60 * 60 * 24 * 31
			const ranges = $giper_baza_stat_ranges.make({})

			ranges.Series( 'Months' ).values( Array.from( { length: 12 }, ( _, i )=> ( i + 1 ) * month ) )

			$mol_assert_equal( ranges.series().slice( -10 ), Array.from( { length: 10 }, ()=> 1 ) )

		},

		'repeated instant tick within one second is not summed'() {

			const ranges = $giper_baza_stat_ranges.make({})
			const at = ( second: number )=> new $mol_time_moment({ year: 2026, month: 0, day: 0, hour: 0, minute: 0, second })

			ranges.tick_instant( 200, at( 1 ) )
			ranges.tick_instant( 200, at( 2 ) )
			ranges.tick_instant( 200, at( 2 ) )
			ranges.tick_instant( 200, at( 3 ) )
			ranges.tick_instant( 200, at( 4 ) )

			$mol_assert_equal( ranges.series().slice( 0, 2 ), [ 200, 200 ] )

		},

		'skipped second keeps instant value'() {

			const ranges = $giper_baza_stat_ranges.make({})
			const at = ( second: number )=> new $mol_time_moment({ year: 2026, month: 0, day: 0, hour: 0, minute: 0, second })

			ranges.tick_instant( 200, at( 1 ) )
			ranges.tick_instant( 200, at( 2 ) )
			ranges.tick_instant( 200, at( 4 ) )
			ranges.tick_instant( 200, at( 5 ) )

			$mol_assert_equal( ranges.series().slice( 0, 3 ), [ 200, 200, 200 ] )

		},

	})
}
